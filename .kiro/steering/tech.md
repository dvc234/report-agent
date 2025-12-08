# Technical Standards and Best Practices

## Technology Stack

- **Framework**: Next.js with TypeScript
- **Runtime**: Node.js
- **Package Manager**: npm
- **Testing**: Jest and property-based testing libraries

## Code Quality Principles

### SOLID Principles

Follow SOLID principles for all code:

- **Single Responsibility Principle**: Each class/module should have one reason to change
- **Open/Closed Principle**: Open for extension, closed for modification
- **Liskov Substitution Principle**: Subtypes must be substitutable for their base types
- **Interface Segregation Principle**: Many specific interfaces are better than one general interface
- **Dependency Inversion Principle**: Depend on abstractions, not concretions

### DRY (Don't Repeat Yourself)

- Extract common logic into reusable functions, classes, or modules
- Use inheritance and composition to avoid code duplication
- Create utility functions for repeated operations
- Leverage TypeScript generics for type-safe reusable code

### Object-Oriented Programming

- Use classes and interfaces to model domain concepts
- Encapsulate data and behavior together
- Favor composition over inheritance when appropriate
- Use access modifiers (private, protected, public) appropriately
- Implement proper abstraction layers

### Clean Code Standards

- **Naming**: Use descriptive, intention-revealing names for variables, functions, and classes
- **Functions**: Keep functions small and focused on a single task
- **Comments**: Write self-documenting code; use comments only when necessary to explain "why", not "what"
- **Formatting**: Maintain consistent indentation, spacing, and code structure
- **Error Handling**: Use proper error handling with typed exceptions
- **Type Safety**: Leverage TypeScript's type system fully - avoid `any` types

## Code Organization

- Organize code by feature/domain, not by technical layer
- Keep related files close together
- Use barrel exports (index.ts) for clean imports
- Separate business logic from framework-specific code
- Create clear boundaries between modules

## TypeScript Best Practices

- Enable strict mode in tsconfig.json
- Define explicit return types for functions
- Use interfaces for object shapes
- Use type aliases for complex types
- Leverage union types and discriminated unions
- Use const assertions where appropriate
- Avoid type assertions unless absolutely necessary

## Next.js Specific Guidelines

- Use App Router for new features
- Implement proper server/client component separation
- Leverage server actions for mutations
- Use proper data fetching patterns (server components, streaming)
- Implement proper error boundaries
- Follow Next.js file-based routing conventions
