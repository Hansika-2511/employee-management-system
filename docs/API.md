# EMS API Documentation

Base URL (local Docker): `http://localhost:4000`

All business routes are under **`/api`**.

| Environment | Base URL |
|-------------|----------|
| Docker / local | `http://localhost:4000` |
| Health check | `GET /api/health` |

---

## Authentication

Most endpoints require a **Bearer JWT** issued by login.

```http
Authorization: Bearer <access_token>
```

- Algorithm: HS256 (server secret `JWT_SECRET`)
- Default expiry: `8h` (`JWT_EXPIRES_IN`)
- Logout adds the token `jti` to a denylist until expiry

### Roles

| Role | Code |
|------|------|
| Super Admin | `SUPER_ADMIN` |
| HR Manager | `HR_MANAGER` |
| Employee | `EMPLOYEE` |

### Permission matrix (summary)

| Action | Super Admin | HR Manager | Employee |
|--------|:-----------:|:----------:|:--------:|
| View dashboard | ✓ | ✓ | ✓ |
| List all employees | ✓ | ✓ | |
| View any employee | ✓ | ✓ | own only |
| Create employee | ✓ | ✓ | |
| Update any employee | ✓ | ✓ | |
| Update own profile (limited) | ✓ | ✓ | ✓ |
| Soft-delete employee | ✓ | | |
| View salary | ✓ | ✓ | own |
| CSV import | ✓ | ✓ | |
| Assign manager | ✓ | ✓ | |
| Assign Super Admin role | ✓ | | |
| Manage departments | ✓ | | |
| View org tree | ✓ | ✓ | ✓ |

**HR Manager cannot** assign role `SUPER_ADMIN`.

---

## Response envelope

### Success

```json
{
  "success": true,
  "data": { }
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      { "path": "email", "message": "Invalid email" }
    ]
  }
}
```

### Error codes

| HTTP | Code | Meaning |
|------|------|---------|
| 400 | `BAD_REQUEST` | Invalid business rule or bad input |
| 400 | `VALIDATION_ERROR` | Zod schema failed |
| 401 | `UNAUTHORIZED` | Missing/invalid/revoked token |
| 403 | `FORBIDDEN` | Authenticated but not allowed |
| 404 | `NOT_FOUND` | Resource or route missing |
| 409 | `CONFLICT` | Unique constraint (email, code, etc.) |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

---

## Endpoints

### Health

#### `GET /api/health`

Public. Liveness probe.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "ems-api",
    "timestamp": "2026-07-18T03:00:00.000Z"
  }
}
```

---

## Auth

### `POST /api/auth/login`

Public.

**Body**

| Field | Type | Rules |
|-------|------|--------|
| `email` | string | Valid email (normalized lower-case) |
| `password` | string | Min 6 characters |

```json
{
  "email": "admin@ems.local",
  "password": "password123"
}
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "cuid...",
      "email": "admin@ems.local",
      "role": "SUPER_ADMIN",
      "name": "Ava Chen",
      "employeeId": "cuid...",
      "designation": "Chief Executive Officer",
      "avatarColor": "#4f46e5",
      "profileImage": null
    }
  }
}
```

**Errors:** `401` invalid credentials; `400` validation.

---

### `POST /api/auth/logout`

Auth required.

Revokes current token. Client should discard the token.

**Response `200`**

```json
{
  "success": true,
  "data": { "loggedOut": true }
}
```

---

### `GET /api/auth/me`

Auth required.

Returns the current user profile (same shape as `user` in login).

**Response `200`**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "email": "...",
      "role": "HR_MANAGER",
      "name": "...",
      "employeeId": "...",
      "designation": "...",
      "avatarColor": "...",
      "profileImage": null
    }
  }
}
```

---

## Employees

All employee routes require authentication.

### Employee object (typical)

```json
{
  "id": "cuid",
  "employeeCode": "EMP-001",
  "firstName": "Ava",
  "lastName": "Chen",
  "email": "admin@ems.local",
  "phone": "+1-555-0101",
  "designation": "Chief Executive Officer",
  "status": "ACTIVE",
  "joiningDate": "2020-01-15T00:00:00.000Z",
  "salary": 240000,
  "profileImage": null,
  "avatarColor": "#4f46e5",
  "departmentId": "...",
  "managerId": null,
  "role": "SUPER_ADMIN",
  "department": { "id": "...", "name": "People & Culture" },
  "manager": null,
  "directReports": [],
  "user": { "id": "...", "role": "SUPER_ADMIN", "email": "admin@ems.local" }
}
```

Notes:

- `salary` is omitted when the caller lacks salary permission (except self may see own).
- `status`: `ACTIVE` | `INACTIVE`
- Soft-deleted rows are hidden from default lists (`deletedAt` set).

---

### `GET /api/employees`

**Permission:** `employees:list` (Super Admin, HR Manager)

**Query parameters**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `q` | string | `""` | Search name, email, employee code |
| `departmentId` | string | — | Filter by department |
| `role` | enum | — | `SUPER_ADMIN` \| `HR_MANAGER` \| `EMPLOYEE` |
| `status` | enum | — | `ACTIVE` \| `INACTIVE` |
| `sortBy` | enum | `name` | `name` \| `joiningDate` \| `employeeCode` |
| `sortOrder` | enum | `asc` | `asc` \| `desc` |
| `page` | int | `1` | Page number (≥ 1) |
| `pageSize` | int | `10` | 1–100 |
| `includeDeleted` | `"true"`\|`"false"` | false | Include soft-deleted |

**Example**

```http
GET /api/employees?q=ava&status=ACTIVE&sortBy=joiningDate&sortOrder=desc&page=1&pageSize=10
Authorization: Bearer <token>
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "employees": [ /* Employee[] */ ],
    "pagination": {
      "total": 8,
      "page": 1,
      "pageSize": 10,
      "totalPages": 1
    }
  }
}
```

---

### `POST /api/employees`

**Permission:** `employees:create`

**Body**

| Field | Type | Required | Notes |
|-------|------|----------|--------|
| `firstName` | string | yes | 1–80 |
| `lastName` | string | yes | 1–80 |
| `email` | string | yes | Unique; creates linked User |
| `designation` | string | yes | Job title |
| `joiningDate` | string | yes | ISO date |
| `phone` | string\|null | no | Phone pattern |
| `employeeCode` | string | no | Auto `EMP-NNN` if omitted |
| `departmentId` | string\|null | no | |
| `managerId` | string\|null | no | Cycle-checked |
| `salary` | number\|null | no | ≥ 0; staff only effectively |
| `status` | enum | no | Default `ACTIVE` |
| `role` | enum | no | Default `EMPLOYEE`; HR cannot set Super Admin |
| `profileImage` | url\|null | no | Valid URL |
| `password` | string | no | Min 6; default `password123` |

**Response `201`**

```json
{
  "success": true,
  "data": { "employee": { /* ... */ } }
}
```

---

### `GET /api/employees/:id`

**Permission:** `employees:view`  
**Access:** Super Admin / HR → any employee; Employee → **own** `employeeId` only.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "employee": {
      /* full detail + manager + directReports */
    }
  }
}
```

---

### `PUT /api/employees/:id`

**Permission:** `employees:update_self` (all roles hit the route; service enforces scope)

| Caller | Allowed fields |
|--------|----------------|
| Super Admin / HR | Full update (role rules apply) |
| Employee (self) | `firstName`, `lastName`, `phone`, `profileImage` only |

**Body:** any subset of create fields (partial).

**Response `200`**

```json
{
  "success": true,
  "data": { "employee": { /* ... */ } }
}
```

---

### `DELETE /api/employees/:id`

**Permission:** `employees:delete` (Super Admin only)

Soft delete: sets `deletedAt`, `status = INACTIVE`. Cannot delete self.

**Response `200`**

```json
{
  "success": true,
  "data": { "deleted": true, "soft": true }
}
```

---

### `GET /api/employees/:id/reportees`

**Permission:** `employees:view`  
Direct reports only (not nested).

**Response `200`**

```json
{
  "success": true,
  "data": {
    "reportees": [ /* Employee[] */ ]
  }
}
```

---

### `PATCH /api/employees/:id/manager`

**Permission:** `employees:assign_manager`

**Body**

```json
{
  "managerId": "cuid-or-null"
}
```

- `managerId: null` clears manager  
- Rejects self-manager and **circular** reporting chains  

**Response `200`**

```json
{
  "success": true,
  "data": { "employee": { /* ... */ } }
}
```

---

### `POST /api/employees/import`

**Permission:** `employees:import`

**Body**

```json
{
  "csv": "firstName,lastName,email,designation,joiningDate\nAda,Lovelace,ada@example.com,Engineer,2024-01-01\n"
}
```

**CSV headers** (case-insensitive):  
`firstName`, `lastName`, `email`, `designation`, `joiningDate` required.  
Optional: `phone`, `salary`, `status`, `role`, `employeeCode`, `departmentId`, `managerId`, `profileImage`.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "imported": 1,
    "failed": 0,
    "errors": [],
    "employees": [ /* created rows */ ]
  }
}
```

Partial success: failed rows listed with `row` (1-based file line) and `message`.

---

## Departments

### `GET /api/departments`

**Permission:** `departments:view`

**Response `200`**

```json
{
  "success": true,
  "data": {
    "departments": [
      {
        "id": "...",
        "name": "Engineering",
        "description": "...",
        "_count": { "employees": 4 }
      }
    ]
  }
}
```

---

### `POST /api/departments`

**Permission:** `departments:manage` (Super Admin)

**Body**

```json
{
  "name": "Marketing",
  "description": "Brand and growth"
}
```

**Response `201`**

```json
{
  "success": true,
  "data": { "department": { /* ... */ } }
}
```

---

## Organization

### `GET /api/organization/tree`

**Permission:** `organization:view`

Returns hierarchy of **active, non-deleted** employees as nested trees.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "total": 7,
    "roots": [
      {
        "id": "...",
        "employeeCode": "EMP-001",
        "firstName": "Ava",
        "lastName": "Chen",
        "designation": "Chief Executive Officer",
        "email": "admin@ems.local",
        "status": "ACTIVE",
        "role": "SUPER_ADMIN",
        "avatarColor": "#4f46e5",
        "profileImage": null,
        "department": { "id": "...", "name": "People & Culture" },
        "children": [
          {
            "id": "...",
            "firstName": "Marcus",
            "children": []
          }
        ]
      }
    ]
  }
}
```

---

## Dashboard

### `GET /api/dashboard`

**Permission:** `dashboard:view`

**Response `200`**

```json
{
  "success": true,
  "data": {
    "stats": {
      "totalEmployees": 8,
      "activeEmployees": 7,
      "inactiveEmployees": 1,
      "departments": 4,
      "headcountPayroll": 1218000
    },
    "charts": {
      "byDepartment": [{ "id": "...", "name": "Engineering", "count": 3 }],
      "byRole": [{ "role": "EMPLOYEE", "label": "Employee", "count": 5 }],
      "byStatus": [{ "status": "ACTIVE", "count": 7 }]
    },
    "recentHires": [
      {
        "id": "...",
        "firstName": "Ava",
        "lastName": "Chen",
        "designation": "Chief Executive Officer",
        "joiningDate": "2020-01-15T00:00:00.000Z",
        "avatarColor": "#4f46e5",
        "profileImage": null,
        "department": { "name": "People & Culture" }
      }
    ]
  }
}
```

`headcountPayroll` is `null` for callers without salary permission.

---

## Demo credentials

Password for all: **`password123`**

| Email | Role |
|-------|------|
| `admin@ems.local` | Super Admin |
| `hr@ems.local` | HR Manager |
| `manager@ems.local` | HR Manager |
| `employee@ems.local` | Employee |

---

## cURL examples

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@ems.local","password":"password123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# List employees
curl -s "http://localhost:4000/api/employees?page=1&pageSize=10" \
  -H "Authorization: Bearer $TOKEN"

# Dashboard
curl -s http://localhost:4000/api/dashboard \
  -H "Authorization: Bearer $TOKEN"

# Org tree
curl -s http://localhost:4000/api/organization/tree \
  -H "Authorization: Bearer $TOKEN"

# Logout
curl -s -X POST http://localhost:4000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

---

## Machine-readable spec

OpenAPI 3.0: [`openapi.yaml`](./openapi.yaml)

Import into Postman, Insomnia, Swagger UI, or Redoc:

```bash
npx @redocly/cli preview-docs docs/openapi.yaml
# or
docker run -p 8080:8080 -e SWAGGER_JSON=/api.yaml -v $(pwd)/docs/openapi.yaml:/api.yaml swaggerapi/swagger-ui
```
