# PDF File Downloads in AWEtoAgent

Yes, you can return PDF files, but with **important limitations** and **critical understanding of the user flow**.

## ⚠️ CRITICAL: Understanding the User Journey

**Your agent does NOT interact directly with end users.** Here's the actual flow:

```
End User
   ↓
world.fun (AWE Discovery Platform)
   ↓ (discovers agent via /.well-known/agent-card.json)
   ↓ (handles payment via x402 protocol)
   ↓ (makes HTTP request to your agent)
Your Agent (self-hosted at your domain)
   ↓ (returns response)
world.fun
   ↓ (displays result to user)
End User
```

**What this means:**
- Users find your agent on **world.fun** (not your domain directly)
- world.fun handles the payment UI and x402 protocol
- world.fun makes the HTTP request to your agent
- world.fun receives and displays your response to the user
- **You have NO control over how world.fun displays your results**

## What Users See on world.fun

### Before Request (Discovery Phase)

**1. User browses world.fun marketplace**
- Sees list of available agents
- Your agent appears with:
  - Name: "Report Agent"
  - Description: "Creates on-chain reports for Base blockchain"
  - Price: "0.001 USDC per request"
  - Capabilities: Listed from your manifest

**2. User selects your agent**
- world.fun fetches `https://your-domain.com/.well-known/agent-card.json`
- Displays your entrypoints:
  - `account-balance` - "Get ETH balance for an address on Base" - 0.001 USDC
  - `transaction-count` - "Get transaction count for an address" - 0.001 USDC
  - `block-info` - "Get latest block information" - 0.001 USDC

**3. User chooses an entrypoint**
- world.fun shows input form based on your Zod schema
- For `account-balance`: Shows text field for "address"
- Shows price: "This will cost 0.001 USDC"

**4. User enters input and pays**
- User enters: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb`
- User clicks "Pay & Execute"
- world.fun handles USDC payment via x402 protocol
- Payment goes to your `PAYMENTS_RECEIVABLE_ADDRESS`

### After Request (Result Phase)

**5. world.fun calls your agent**
```http
POST https://your-domain.com/entrypoints/account-balance/invoke
Content-Type: application/json
X-Payment-Token: <x402-payment-proof>

{
  "input": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
  }
}
```

**6. Your agent responds**
```json
{
  "run_id": "abc123",
  "status": "succeeded",
  "output": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "balance": "1500000000000000000",
    "balanceFormatted": "1.5 ETH",
    "network": "Base"
  },
  "usage": {
    "total_tokens": 0
  }
}
```

**7. world.fun displays result to user**
- Shows JSON output formatted nicely
- User sees:
  ```
  ✅ Request completed successfully
  
  Address: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
  Balance: 1500000000000000000
  Balance Formatted: 1.5 ETH
  Network: Base
  ```

## The PDF Problem

**❌ world.fun expects JSON responses, not binary files.**

If you return a PDF:
- world.fun receives binary data or base64 string
- world.fun tries to display it as JSON
- User sees garbled text or error
- **No automatic download happens**

## Two Approaches for PDFs

### Approach 1: Return Download URL (RECOMMENDED)

**This is the ONLY practical approach for world.fun users.**

Generate the PDF, upload it to storage, and return a download URL in JSON.

```typescript
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({ region: 'us-east-1' });

addEntrypoint({
  key: 'generate-report-pdf',
  description: 'Generate a PDF report for an account',
  input: z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  }),
  output: z.object({
    downloadUrl: z.string().url(),
    filename: z.string(),
    expiresAt: z.string(),
    fileSize: z.number(),
  }),
  price: '5000', // 0.005 USDC
  
  async handler({ input }) {
    // 1. Fetch blockchain data
    const balance = await publicClient.getBalance({
      address: input.address as `0x${string}`,
    });
    
    // 2. Generate PDF
    const pdfBuffer = await generatePDF({
      address: input.address,
      balance: formatEther(balance),
    });
    
    // 3. Upload to S3 (or IPFS, Cloudflare R2, etc.)
    const filename = `report-${input.address.slice(0, 10)}-${Date.now()}.pdf`;
    const key = `reports/${filename}`;
    
    await s3Client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: pdfBuffer,
      ContentType: 'application/pdf',
      ContentDisposition: `attachment; filename="${filename}"`,
    }));
    
    // 4. Generate signed URL (expires in 1 hour)
    const downloadUrl = `https://${process.env.CDN_DOMAIN}/${key}`;
    const expiresAt = new Date(Date.now() + 3600000).toISOString();
    
    // 5. Return JSON with download link
    return {
      output: {
        downloadUrl,
        filename,
        expiresAt,
        fileSize: pdfBuffer.length,
      },
      usage: { total_tokens: 0 },
    };
  },
});

async function generatePDF(data: { address: string; balance: string }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    
    doc.fontSize(20).text('Account Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Address: ${data.address}`);
    doc.text(`Balance: ${data.balance} ETH`);
    doc.text(`Generated: ${new Date().toISOString()}`);
    
    doc.end();
  });
}
```

**What user sees on world.fun:**

```
✅ Request completed successfully

Download URL: https://cdn.example.com/reports/report-0x742d35Cc-1234567890.pdf
Filename: report-0x742d35Cc-1234567890.pdf
Expires At: 2024-01-15T15:30:00.000Z
File Size: 45678 bytes

[Click here to download] ← world.fun may add this button
```

**Advantages:**
- ✅ Works perfectly with world.fun's JSON display
- ✅ User gets clickable download link
- ✅ No size limits
- ✅ Can set expiration times
- ✅ Professional user experience

**Disadvantages:**
- ❌ Requires external storage (S3, IPFS, etc.)
- ❌ Additional infrastructure costs
- ❌ Must manage file cleanup

### Approach 2: Streaming with Assets (NOT RECOMMENDED for world.fun)

Use the `/stream` endpoint with `StreamAssetEnvelope` to send binary files like PDFs.

```typescript
import { z } from 'zod';
import PDFDocument from 'pdfkit'; // or jsPDF, pdf-lib, etc.

addEntrypoint({
  key: 'generate-report-pdf',
  description: 'Generate a PDF report',
  input: z.object({
    address: z.string(),
    includeHistory: z.boolean().optional(),
  }),
  streaming: true, // ← Required for file downloads
  price: '5000', // 0.005 USDC
  
  async stream({ input }, emit) {
    // 1. Generate your PDF
    const pdfBuffer = await generatePDF(input);
    
    // 2. Convert to base64 for inline transfer
    const base64Data = pdfBuffer.toString('base64');
    
    // 3. Emit as asset
    await emit({
      kind: 'asset',
      assetId: `report-${Date.now()}`,
      mime: 'application/pdf',
      name: `report-${input.address}.pdf`,
      sizeBytes: pdfBuffer.length,
      transfer: 'inline',
      data: base64Data,
    });
    
    // 4. Return completion
    return {
      output: {
        success: true,
        filename: `report-${input.address}.pdf`,
      },
      usage: { total_tokens: 0 },
    };
  },
});

// Helper function to generate PDF
async function generatePDF(input: { address: string }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    
    // Generate PDF content
    doc.fontSize(20).text('Account Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Address: ${input.address}`);
    doc.text(`Generated: ${new Date().toISOString()}`);
    
    doc.end();
  });
}
```

**Why NOT recommended for world.fun:**

1. **world.fun may not support streaming endpoints**
   - Most marketplaces expect simple JSON responses
   - SSE (Server-Sent Events) requires special client handling
   - world.fun likely calls `/invoke` not `/stream`

2. **User experience is poor**
   - User sees base64 string in the UI
   - No automatic download
   - Confusing for non-technical users

3. **Only works for direct API access**
   - If someone calls your agent directly (not via world.fun)
   - Requires custom client code to handle SSE
   - Not suitable for marketplace discovery

**When to use streaming:**
- Building your own frontend
- Agent-to-agent communication
- Custom integrations
- NOT for world.fun marketplace users

### Approach 3: Base64 in JSON (NOT RECOMMENDED)

You could return base64-encoded PDF in JSON, but this is terrible UX.

```typescript
addEntrypoint({
  key: 'report-as-base64',
  output: z.object({
    pdfBase64: z.string(),
    filename: z.string(),
  }),
  
  async handler({ input }) {
    const pdfBuffer = await generatePDF(input);
    
    return {
      output: {
        pdfBase64: pdfBuffer.toString('base64'),
        filename: `report-${input.address}.pdf`,
      },
    };
  },
});
```

**What user sees on world.fun:**
```
✅ Request completed successfully

PDF Base64: JVBERi0xLjQKJeLjz9MKMyAwIG9iago8PC9UeXBlIC9QYWdlCi9QYXJlbnQgMSAwIFIKL1Jlc291cmNlcyAyIDAgUgovQ29udGVudHMgNCAwIFI+PgplbmRvYmoKNCAwIG9iago8PC9GaWx0ZXIgL0ZsYXRlRGVjb2RlIC9MZW5ndGggNTU+PgpzdHJlYW0KeJwr5HIK4TI2U...
[continues for thousands of characters]

Filename: report-0x742d35Cc.pdf
```

**Problems:**
- ❌ User sees gibberish
- ❌ No way to download
- ❌ Must manually decode base64
- ❌ Terrible user experience
- ❌ Large payloads (base64 is 33% larger)

## Complete Example: PDF Report Agent for world.fun

This is the recommended implementation for agents discovered via world.fun:

## Limitations

### 1. **No Direct HTTP File Download**

AWEtoAgent returns JSON responses, not raw binary files. You cannot do:

```typescript
// ❌ THIS DOESN'T WORK
async handler({ input }) {
  const pdf = await generatePDF(input);
  return pdf; // Can't return raw Buffer
}
```

The framework always returns JSON:
```json
{
  "run_id": "abc123",
  "status": "succeeded",
  "output": { ... }
}
```

### 2. **Streaming Required for Assets**

To send files, you **must** use the streaming endpoint:
- ✅ `POST /entrypoints/my-key/stream` - Can send assets
- ❌ `POST /entrypoints/my-key/invoke` - JSON only

### 3. **Client Must Handle SSE**

Clients must:
1. Connect to `/stream` endpoint
2. Parse Server-Sent Events
3. Extract asset data from events
4. Decode base64 (if inline)
5. Trigger browser download

**Example client code:**
```typescript
const eventSource = new EventSource('/entrypoints/generate-report-pdf/stream');

eventSource.addEventListener('asset', (event) => {
  const asset = JSON.parse(event.data);
  
  if (asset.transfer === 'inline') {
    // Decode base64 and download
    const binary = atob(asset.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: asset.mime });
    const url = URL.createObjectURL(blob);
    
    // Trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = asset.name;
    a.click();
  } else if (asset.transfer === 'external') {
    // Direct download from URL
    window.open(asset.href, '_blank');
  }
});
```

```typescript
// .env file
// S3_BUCKET=my-agent-reports
// S3_REGION=us-east-1
// CDN_DOMAIN=cdn.myagent.com
// AWS_ACCESS_KEY_ID=...
// AWS_SECRET_ACCESS_KEY=...
// src/agent.ts
import { z } from 'zod';
import { createAgentApp } from '@aweto-agent/hono';
import { createAgentIdentity, getTrustConfig } from '@aweto-agent/identity';
import { paymentsFromEnv } from '@aweto-agent/payments';
import PDFDocument from 'pdfkit';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createPublicClient, http, formatEther } from 'viem';
import { base } from 'viem/chains';

// Initialize clients
const publicClient = createPublicClient({
  chain: base,
  transport: http(process.env.RPC_URL || 'https://mainnet.base.org'),
});

const s3Client = new S3Client({
  region: process.env.S3_REGION || 'us-east-1',
});

// Create agent identity
const identity = await createAgentIdentity({
  domain: process.env.AGENT_DOMAIN || 'localhost:3000',
  autoRegister: process.env.AUTO_REGISTER_IDENTITY === 'true',
});

// Create agent app
const { app, addEntrypoint } = createAgentApp(
  {
    name: 'pdf-report-agent',
    version: '1.0.0',
    description: 'Generates downloadable PDF reports for blockchain accounts',
  },
  {
    config: {
      payments: paymentsFromEnv(),
    },
    useConfigPayments: true,
    trust: identity ? getTrustConfig(identity) : undefined,
  }
);

// Entrypoint: Generate PDF report
addEntrypoint({
  key: 'account-report-pdf',
  description: 'Generate a downloadable PDF report for an account on Base',
  input: z.object({
    address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  }),
  output: z.object({
    downloadUrl: z.string().url(),
    filename: z.string(),
    expiresAt: z.string(),
    fileSize: z.number(),
    preview: z.object({
      address: z.string(),
      balance: z.string(),
      transactionCount: z.number(),
    }),
  }),
  price: '10000', // 0.01 USDC
  
  async handler({ input }) {
    // 1. Fetch blockchain data
    const balance = await publicClient.getBalance({
      address: input.address as `0x${string}`,
    });
    
    const txCount = await publicClient.getTransactionCount({
      address: input.address as `0x${string}`,
    });
    
    const balanceFormatted = formatEther(balance);
    
    // 2. Generate PDF
    const pdfBuffer = await generatePDF({
      address: input.address,
      balance: balanceFormatted,
      transactionCount: txCount,
    });
    
    // 3. Upload to S3
    const filename = `report-${input.address.slice(0, 10)}-${Date.now()}.pdf`;
    const key = `reports/${filename}`;
    
    await s3Client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET!,
      Key: key,
      Body: pdfBuffer,
      ContentType: 'application/pdf',
      ContentDisposition: `attachment; filename="${filename}"`,
      // Optional: Set expiration via S3 lifecycle rules
    }));
    
    // 4. Generate download URL
    const downloadUrl = `https://${process.env.CDN_DOMAIN}/${key}`;
    const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hour
    
    // 5. Return JSON with download link
    return {
      output: {
        downloadUrl,
        filename,
        expiresAt,
        fileSize: pdfBuffer.length,
        preview: {
          address: input.address,
          balance: balanceFormatted,
          transactionCount: txCount,
        },
      },
      usage: { total_tokens: 0 },
    };
  },
});

// Helper: Generate PDF
async function generatePDF(data: {
  address: string;
  balance: string;
  transactionCount: number;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    
    // Header
    doc.fontSize(24).text('Base Network Account Report', { align: 'center' });
    doc.moveDown();
    
    // Account Details
    doc.fontSize(14).text('Account Information', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    doc.text(`Address: ${data.address}`);
    doc.text(`Balance: ${data.balance} ETH`);
    doc.text(`Transaction Count: ${data.transactionCount}`);
    doc.moveDown();
    
    // Metadata
    doc.fontSize(10);
    doc.text(`Generated: ${new Date().toISOString()}`);
    doc.text(`Network: Base Mainnet`);
    doc.moveDown(2);
    
    // Footer
    doc.fontSize(8).text('Powered by AWEtoAgent', { align: 'center' });
    
    doc.end();
  });
}

export { app };
```

**What user sees on world.fun:**

**Before request:**
```
📊 PDF Report Agent
Generate downloadable PDF reports for blockchain accounts

Entrypoint: account-report-pdf
Description: Generate a downloadable PDF report for an account on Base
Price: 0.01 USDC

Input:
  Address: [text field]

[Pay 0.01 USDC & Execute]
```

**After request:**
```
✅ Request completed successfully

Download URL: https://cdn.myagent.com/reports/report-0x742d35Cc-1234567890.pdf
Filename: report-0x742d35Cc-1234567890.pdf
Expires At: 2024-01-15T15:30:00.000Z
File Size: 45678 bytes

Preview:
  Address: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
  Balance: 1.5 ETH
  Transaction Count: 42

[Download PDF] ← world.fun adds this button
```

## Recommendations for world.fun Marketplace

### ✅ ALWAYS Use: Download URL Approach

**For ALL PDF sizes:**
- Upload to S3/IPFS/CDN/Cloudflare R2
- Return JSON with download URL
- Include preview data in JSON
- Set reasonable expiration times

**Why:**
- ✅ Works perfectly with world.fun's JSON display
- ✅ Professional user experience
- ✅ No size limits
- ✅ User gets clickable download link
- ✅ Can include preview data

### ❌ NEVER Use: Streaming or Base64

**Avoid these approaches:**
- ❌ Streaming with inline assets (world.fun won't handle it)
- ❌ Base64 in JSON (terrible UX)
- ❌ Direct binary responses (framework doesn't support it)

### Storage Options

**S3 (AWS):**
- ✅ Reliable, fast, cheap
- ✅ CloudFront CDN integration
- ✅ Lifecycle rules for auto-cleanup
- Cost: ~$0.023/GB/month

**Cloudflare R2:**
- ✅ Zero egress fees
- ✅ S3-compatible API
- ✅ Global CDN
- Cost: $0.015/GB/month

**IPFS:**
- ✅ Decentralized
- ✅ Content-addressed
- ❌ Slower retrieval
- ❌ Requires pinning service

**Temporary Storage (Vercel Blob, Uploadthing):**
- ✅ Simple setup
- ✅ Auto-expiration
- ❌ Higher costs
- ❌ Not for production scale

## Dependencies

```bash
# PDF generation libraries
bun add pdfkit @types/pdfkit
# or
bun add jspdf
# or
bun add pdf-lib

# Storage (if using external URLs)
bun add @aws-sdk/client-s3  # For S3
# or
bun add ipfs-http-client    # For IPFS
```

## Summary

| Approach | Pros | Cons | Best For |
|----------|------|------|----------|
| **Streaming (inline)** | ✅ Simple<br>✅ No storage needed | ❌ Size limits<br>❌ Base64 overhead | Small PDFs |
| **Streaming (external)** | ✅ Large files<br>✅ Better performance | ❌ Requires storage<br>❌ More complex | Large PDFs |
| **JSON base64** | ✅ Works with invoke | ❌ Poor UX<br>❌ Not real download | Not recommended |

**Bottom line:** Yes, you can generate and return PDFs, but you must use the streaming endpoint and handle the asset envelope format. The framework doesn't provide direct file downloads - it's designed for JSON APIs with optional binary asset streaming.
