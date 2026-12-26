# domain-redirect Specification

## Purpose

Defines the HTTP domain redirect middleware and `getDomainRedirectUrl` helper that canonicalizes non-primary named hostnames to `APP_PRIMARY_URL` while passing through IP-addressed Host headers and malformed/unset configurations safely.

## Requirements

### Requirement: Named non-primary hostname triggers redirect to primary domain

The system SHALL redirect requests whose `Host` header contains a named hostname that differs from the configured `APP_PRIMARY_URL` hostname, returning an absolute URL pointing to the primary origin.

#### Scenario: fly.dev hostname redirects to primary

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `cookbook-tanstack.fly.dev`
- **Then** the function returns a redirect URL beginning with `https://recipe.dougis.com`

#### Scenario: Primary hostname passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `recipe.dougis.com`
- **Then** the function returns `null`

#### Scenario: Path and query string are preserved on redirect

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request for `/recipes/123?ref=email` on a non-primary host
- **Then** the returned URL is `https://recipe.dougis.com/recipes/123?ref=email`

### Requirement: IP-addressed Host headers pass through without redirect

The system SHALL return `null` from `getDomainRedirectUrl` when the request `Host` header resolves to an IPv4 or IPv6 address, regardless of the configured `APP_PRIMARY_URL`. IP-addressed Host headers indicate system/internal traffic (health checks, load balancer pings).

#### Scenario: IPv4 host passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `1.2.3.4` or `1.2.3.4:3000`
- **Then** the function returns `null`

#### Scenario: IPv6 host (bracketed, with port) passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `[fdaa:1e:bb7b:a7b:652:ebdb:c00e:2]:3000`
- **Then** the function returns `null`

#### Scenario: IPv6 loopback passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `[::1]:3000`
- **Then** the function returns `null`

#### Scenario: IPv4 loopback passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** `getDomainRedirectUrl` is called with a request whose `Host` header is `127.0.0.1:3000`
- **Then** the function returns `null`

### Requirement: Security — IP passthrough does not expose redirect bypass

The system SHALL pass IP-addressed Host headers through without bypassing authentication or authorization checks.

#### Scenario: IP passthrough does not expose redirect bypass for crafted browser requests

- **Given** an external client sends a request with `Host: 1.2.3.4` (spoofed IP host)
- **When** the request reaches the domain redirect middleware
- **Then** the request passes through (not redirected) and the app serves normally — no sensitive behavior is exposed and no authorization is bypassed

### Requirement: Domain redirect middleware

The system SHALL redirect HTTP requests whose named `Host` header differs from `APP_PRIMARY_URL` with status `301` for `GET`/`HEAD` and `308` for all other methods, preserving path and query string, and SHALL pass through requests when `Host` or `APP_PRIMARY_URL` is absent.

#### Scenario: Request to old domain redirects with path preserved

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** a request arrives with `Host: cookbook-tanstack.fly.dev` and path `/recipes/123?q=foo`
- **Then** the response has status `301` (GET) or `308` (non-GET/HEAD) and `Location: https://recipe.dougis.com/recipes/123?q=foo`

#### Scenario: Request to primary domain passes through unchanged

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** a request arrives with `Host: recipe.dougis.com` and path `/recipes/123`
- **Then** the middleware calls `next()` and the response is the normal application response (not a redirect)

#### Scenario: Request with no Host header passes through

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** a request arrives with no `Host` header
- **Then** the middleware calls `next()` — no redirect is issued

#### Scenario: `APP_PRIMARY_URL` not set — middleware skips redirect

- **Given** `APP_PRIMARY_URL` is undefined or empty
- **When** any request arrives
- **Then** the middleware calls `next()` — no redirect is issued and no runtime error is thrown

#### Scenario: Query string is preserved on redirect

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** a request arrives with `Host: cookbook-tanstack.fly.dev` and path `/search?q=pasta&page=2`
- **Then** `Location` header is `https://recipe.dougis.com/search?q=pasta&page=2`

### Requirement: Performance of domain redirect check

The domain redirect middleware SHALL compare request and primary hostnames synchronously in memory without performing I/O.

#### Scenario: Redirect adds negligible overhead for primary domain requests

- **Given** the app is serving traffic on the primary domain
- **When** middleware runs the host comparison
- **Then** no measurable latency is added (single string comparison, no I/O)

### Requirement: Security of domain redirect target

The domain redirect middleware SHALL construct redirect `Location` headers exclusively from the server-configured `APP_PRIMARY_URL` with an explicit scheme, never from untrusted request headers.

#### Scenario: Redirect uses absolute URL with explicit scheme

- **Given** `APP_PRIMARY_URL` is `https://recipe.dougis.com`
- **When** a redirect is issued
- **Then** the `Location` header is an absolute HTTPS URL — not a relative path or protocol-relative URL

#### Scenario: Redirect target is controlled by server env var, not request input

- **Given** any request with any `Host` header value
- **When** the redirect fires
- **Then** the redirect target hostname is always derived from `APP_PRIMARY_URL` (server-side env), never from the request itself — preventing open redirect attacks

### Requirement: Reliability of malformed APP_PRIMARY_URL handling

The domain redirect middleware SHALL catch URL parsing errors when `APP_PRIMARY_URL` is malformed and pass the request through to `next()` without crashing.

#### Scenario: Middleware error does not crash the request

- **Given** `APP_PRIMARY_URL` is malformed (e.g., not a valid URL)
- **When** the middleware attempts to parse it
- **Then** the error is caught and `next()` is called — request is not dropped and no error is thrown
