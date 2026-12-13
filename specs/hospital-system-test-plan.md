# Hospital System Patient API Test Plan

## Application Overview

The application is an Express REST API for managing patient records. It exposes list, create, update, and delete operations under `/patients`, backed by PostgreSQL.

No frontend UI or authentication layer is currently implemented.

The test plan covers functional API behavior, input validation, database integrity, error handling, and runtime configuration.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/patients` | Retrieve all patients |
| POST | `/patients` | Create a patient |
| PUT | `/patients/:id` | Update an existing patient |
| DELETE | `/patients/:id` | Delete an existing patient |

## Test Scenarios

### 1. Patient Listing

**Seed:** `seed.spec.ts`

#### 1.1. List patients successfully

**File:** `tests/patients/list.spec.ts`

**Steps:**

1. Ensure the database contains a known set of patient records.
2. Send GET `/patients`.

**Expected Results:**

- Response status is 200.
- Response body is an array.
- Each record contains `patient_id` and `name`.
- All seeded patients are present.
- Response content type is `application/json`.

#### 1.2. List patients when the database is empty

**File:** `tests/patients/list.spec.ts`

**Steps:**

1. Prepare an isolated test database with no patient records.
2. Send GET `/patients`.

**Expected Results:**

- Response status is 200.
- Response body is an empty array.
- No server error occurs.

#### 1.3. List patients when the database is unavailable

**File:** `tests/patients/list.spec.ts`

**Steps:**

1. Make PostgreSQL unavailable in the test environment.
2. Send GET `/patients`.

**Expected Results:**

- Response status is 500.
- No patient data is returned as a successful response.
- Sensitive information and stack traces are not exposed.

**Known Gap:** The GET endpoint currently lacks explicit error handling. A consistent JSON error response must be implemented.

### 2. Patient Creation

**Seed:** `seed.spec.ts`

#### 2.1. Create a patient with a valid name

**File:** `tests/patients/create.spec.ts`

**Steps:**

1. Send POST `/patients` with a valid, unique test name.
2. Send GET `/patients`.

**Expected Results:**

- Response status is 201.
- Response message is "patient created successfully".
- The newly created patient appears in the GET response.
- The patient has a generated identifier.

#### 2.2. Reject missing or non-string names

**File:** `tests/patients/create.spec.ts`

**Steps:**

Send POST `/patients` with:

- No request body.
- Missing name property.
- Null name.
- Numeric name.
- Boolean name.
- Array name.
- Object name.

**Expected Results:**

- Response status is 400.
- Response message is "name must be a string".
- No patient record is created.

#### 2.3. Verify name length boundaries

**File:** `tests/patients/create.spec.ts`

**Steps:**

Send POST `/patients` with names of different lengths.

| Name Length | Expected Status |
|---|---|
| 0 characters | 400 |
| 1 character | 400 |
| 2 characters | 201 |
| 99 characters | 201 |
| 100 characters | 201 |
| 101 characters | 400 |

**Expected Results:**

- Names containing between 2 and 100 characters after trimming are accepted, provided they satisfy the other validation rules.
- Names outside the permitted boundaries are rejected.
- Rejected requests do not create database records.

#### 2.4. Reject names containing digits

**File:** `tests/patients/create.spec.ts`

**Steps:**

Send POST `/patients` with names containing digits, such as:

- `John1`
- `2Alex`
- `Da3vid`

**Expected Results:**

- Response status is 400.
- Response message is "name must not contain numbers".
- No patient record is created.

#### 2.5. Normalize surrounding whitespace

**File:** `tests/patients/create.spec.ts`

**Steps:**

1. Send POST `/patients` with a valid name containing leading and trailing whitespace.
2. Send GET `/patients`.

**Expected Results:**

- Response status is 201.
- Leading and trailing whitespace is removed.
- The stored name matches the normalized value.

#### 2.6. Handle unexpected database errors

**File:** `tests/patients/create.spec.ts`

**Steps:**

1. Simulate an unexpected database error in the test environment.
2. Send POST `/patients` with a valid name.

**Expected Results:**

- Response status is 500.
- Response message is "Internal server error".
- Sensitive database information is not exposed.

### 3. Patient Update

**Seed:** `seed.spec.ts`

#### 3.1. Update an existing patient

**File:** `tests/patients/update.spec.ts`

**Steps:**

1. Create or seed a patient.
2. Send PUT `/patients/:id` with a valid new name.
3. Send GET `/patients`.

**Expected Results:**

- Response status is 200.
- Response message is "Patient updated successfully!".
- The intended patient's name is updated.
- The patient identifier remains unchanged.
- Other patient records remain unchanged.

#### 3.2. Reject invalid patient identifiers

**File:** `tests/patients/update.spec.ts`

**Steps:**

Send PUT requests with invalid identifiers.

| Patient ID | Expected Status |
|---|---|
| Omitted ID | 404 |
| `0` | 400 |
| `-1` | 400 |
| `2.5` | 400 |
| `abc` | 400 |
| Whitespace only | 400 |

**Expected Results:**

- Invalid identifiers that reach the route return 400.
- Response message is "Invalid id".
- An omitted identifier returns 404 because the route does not match.
- No patient records are changed.

#### 3.3. Return not found for a nonexistent patient

**File:** `tests/patients/update.spec.ts`

**Steps:**

1. Identify a valid positive integer that does not exist in the patient table.
2. Send PUT `/patients/:id` with a valid new name.

**Expected Results:**

- Response status is 404.
- Response message is "Patient not found!".
- No patient records are changed.

#### 3.4. Reject invalid update names

**File:** `tests/patients/update.spec.ts`

**Steps:**

Send PUT `/patients/:id` with:

- Missing name.
- Null name.
- Numeric name.
- Boolean name.
- Empty name.
- Whitespace-only name.
- One-character name.

**Expected Results:**

- Response status is 400.
- Missing or non-string names return "Invalid name".
- Names shorter than two characters after trimming return "Name must have at least 2 characters".
- No patient records are changed.

#### 3.5. Verify consistent name validation

**File:** `tests/patients/update.spec.ts`

**Steps:**

Send PUT `/patients/:id` with:

- A name containing digits.
- A name exceeding 100 characters.
- A valid name containing surrounding whitespace.

**Expected Results:**

- Names containing digits are rejected with 400.
- Names exceeding 100 characters are rejected with 400.
- Surrounding whitespace is removed before storing valid names.

**Known Gap:** These validation and normalization rules are implemented in POST but are not yet implemented consistently in PUT.

#### 3.6. Handle unexpected database errors

**File:** `tests/patients/update.spec.ts`

**Steps:**

1. Simulate an unexpected database error in the test environment.
2. Send PUT `/patients/:id` with a valid identifier and name.

**Expected Results:**

- Response status is 500.
- Response message is "Internal server error".
- Sensitive information is not exposed.

**Known Gap:** The PUT endpoint currently lacks explicit try/catch error handling.

### 4. Patient Deletion

**Seed:** `seed.spec.ts`

#### 4.1. Delete an existing patient without visits

**File:** `tests/patients/delete.spec.ts`

**Steps:**

1. Create or seed a patient without dependent visit records.
2. Send DELETE `/patients/:id`.
3. Send GET `/patients`.
4. Repeat the DELETE request.

**Expected Results:**

- First DELETE returns 200.
- Response message is "Patient deleted successfully!".
- The deleted patient is absent from the GET response.
- Second DELETE returns 404.
- Other patient records remain unchanged.

#### 4.2. Reject invalid patient identifiers

**File:** `tests/patients/delete.spec.ts`

**Steps:**

Send DELETE requests with invalid identifiers.

| Patient ID | Expected Status |
|---|---|
| Omitted ID | 404 |
| `0` | 400 |
| `-1` | 400 |
| `2.5` | 400 |
| `abc` | 400 |
| Whitespace only | 400 |

**Expected Results:**

- Invalid identifiers that reach the route return 400.
- Response message is "Invalid ID".
- An omitted identifier returns 404 because the route does not match.
- No patient records are deleted.

#### 4.3. Return not found for a nonexistent patient

**File:** `tests/patients/delete.spec.ts`

**Steps:**

1. Identify a valid positive integer that does not exist in the patient table.
2. Send DELETE `/patients/:id`.

**Expected Results:**

- Response status is 404.
- Response message is "Patient not found!".
- No other patient records are deleted.

#### 4.4. Prevent deletion of a patient with existing visits

**File:** `tests/patients/delete.spec.ts`

**Steps:**

1. Create or identify a test patient with one or more dependent visit records.
2. Send DELETE `/patients/:id`.
3. Verify the patient and visit records.

**Expected Results:**

- Response status is 409.
- Response message is "Cannot delete patient with existing visits".
- PostgreSQL enforces the foreign key constraint.
- The patient remains in the database.
- All associated visit records remain unchanged.

#### 4.5. Handle unexpected database errors

**File:** `tests/patients/delete.spec.ts`

**Steps:**

1. Simulate an unexpected error other than PostgreSQL foreign key violation `23503`.
2. Send DELETE `/patients/:id`.

**Expected Results:**

- Response status is 500.
- Response message is "Internal server error".
- The error is not incorrectly classified as a 409 Conflict.
- Sensitive database information is not exposed.

### 5. Cross-Endpoint Consistency and Resilience

**Seed:** `seed.spec.ts`

#### 5.1. Complete patient lifecycle

**File:** `tests/patients/lifecycle.spec.ts`

**Steps:**

1. Create a patient using POST `/patients`.
2. Retrieve the patient using GET `/patients`.
3. Update the patient using PUT `/patients/:id`.
4. Verify the updated record using GET `/patients`.
5. Delete the patient using DELETE `/patients/:id`.
6. Send GET `/patients` again.

**Expected Results:**

- Creation returns 201.
- The created patient appears in the patient list.
- Update returns 200.
- Only the intended patient is updated.
- Deletion returns 200.
- The deleted patient is absent from subsequent GET responses.

#### 5.2. Verify unsupported methods and malformed JSON

**File:** `tests/patients/http.spec.ts`

**Steps:**

1. Send an unsupported method, such as PATCH `/patients`.
2. Send malformed JSON to POST `/patients`.
3. Send malformed JSON to PUT `/patients/:id`.

**Expected Results:**

- Unsupported methods return 404 under the current Express routing configuration.
- Malformed JSON returns 400.
- No database records are created or modified.
- The application continues running.
- Sensitive information and stack traces are not exposed.

#### 5.3. Verify database configuration and connectivity

**File:** `tests/patients/resilience.spec.ts`

**Steps:**

1. Start the application with a valid PostgreSQL configuration.
2. Verify that the database pool is imported and exported correctly.
3. Send GET `/patients`.
4. Repeat the test with an invalid database configuration in an isolated test environment.

**Expected Results:**

- The application starts successfully with valid configuration.
- The database pool supports successful SQL queries.
- GET `/patients` returns 200 when the database is available.
- Invalid database configuration results in a controlled connection or request failure.
- Database credentials are not exposed in API responses.

#### 5.4. Verify SQL injection protection

**File:** `tests/patients/security.spec.ts`

**Steps:**

1. Send SQL-like input through patient names and identifiers in an isolated test database.
2. Verify the API responses.
3. Verify the database structure and existing records.

**Expected Results:**

- Parameterized SQL queries prevent user input from being executed as SQL commands.
- Invalid identifiers are rejected.
- Input that satisfies name validation is treated as literal data.
- Database tables remain intact.
- No unintended records are modified or deleted.

### 6. Test Data Management

- Use a dedicated test database.
- Use unique synthetic patient names.
- Do not use real patient information.
- Create required test records before each test.
- Remove test records after execution.
- Keep tests independent.
- Do not depend on fixed patient identifiers.
- Restore database connectivity after outage testing.

### 7. Known Issues and Improvements

| Issue | Recommended Improvement |
|---|---|
| GET lacks explicit error handling | Add consistent try/catch handling |
| PUT lacks explicit error handling | Add consistent try/catch handling |
| POST and PUT validation differ | Reuse shared name validation |
| PUT does not trim names before storage | Normalize names consistently |
| ID validation accepts some nonstandard numeric formats | Enforce valid PostgreSQL integer identifiers |
| DELETE uses JSONP in its fallback response if not yet corrected | Use standard JSON responses |
| No authentication or authorization | Implement access control before production use |
| No centralized error middleware | Introduce reusable error handling |

### 8. Test Execution Status

This document defines planned test scenarios. Automated test implementation and execution results will be documented separately.

Planned automation framework: Playwright API Testing with TypeScript.

Test results should include:

- Test scenario.
- Expected result.
- Actual result.
- Pass or fail status.
- Defect details, when applicable.
- Execution date.
