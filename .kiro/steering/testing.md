# Testing Standards

## Testing Philosophy

Testing is mandatory for all features. Tests validate correctness and prevent regressions.

## Test Requirements

- **Every feature MUST have tests** - No exceptions
- Write tests for all new functionality
- Update tests when modifying existing functionality
- Maintain high test coverage for critical paths

## Types of Tests

### Unit Tests

- Test individual functions, classes, and modules in isolation
- Mock external dependencies
- Focus on specific behaviors and edge cases
- Use descriptive test names that explain what is being tested

### Property-Based Tests

- Test universal properties that should hold across all inputs
- Use property-based testing libraries (fast-check for TypeScript)
- Generate random inputs to discover edge cases
- Validate invariants and mathematical properties
- Complement unit tests with broader input coverage

### Integration Tests

- Test interactions between multiple components
- Verify that modules work correctly together
- Test API endpoints and data flows
- Use realistic test data

## Testing Best Practices

### Test Structure

- Follow Arrange-Act-Assert (AAA) pattern
- One assertion per test when possible
- Keep tests simple and focused
- Use setup/teardown appropriately

### Test Naming

- Use descriptive names: `should_return_error_when_input_is_empty`
- Name tests to describe behavior, not implementation
- Make test intent clear from the name alone

### Test Data

- Use realistic test data
- Create test fixtures for complex objects
- Avoid magic numbers - use named constants
- Generate random data for property-based tests

## Critical Testing Rules

### Never Cheat Tests

- **NEVER modify tests to make them pass** - Fix the actual code instead
- Tests reveal bugs - don't hide them by changing assertions
- If a test fails, the code is wrong, not the test
- Changing tests to pass is a critical violation of testing integrity

### Two-Try Rule

- If a test isn't fixed after **two attempts**, stop and ask for human intervention
- Don't keep trying the same approach repeatedly
- Explain what you've tried and what the issue appears to be
- Let humans make decisions on complex test failures

### Test Integrity

- Tests must validate real functionality, not mocked behavior
- Don't use mocks to bypass actual logic testing
- Tests should fail when code is broken
- Tests should pass when code is correct

## Test Organization

- Co-locate tests with source files using `.test.ts` suffix
- Group related tests using `describe` blocks
- Use `beforeEach`/`afterEach` for common setup/teardown
- Keep test files focused on a single module or feature

## Running Tests

- Run tests before committing code
- Ensure all tests pass in CI/CD pipeline
- Run property-based tests with sufficient iterations (minimum 100)
- Fix failing tests immediately - don't accumulate test debt

## Test Coverage

- Aim for high coverage of critical business logic
- Don't obsess over 100% coverage - focus on meaningful tests
- Cover edge cases and error conditions
- Test both happy paths and failure scenarios
