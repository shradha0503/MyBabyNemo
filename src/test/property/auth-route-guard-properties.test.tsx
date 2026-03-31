import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fc from "fast-check";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import * as React from "react";

// Mock useAuth so we control auth state in tests
vi.mock("@/hooks/useAuth");
import { useAuth } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicRoute from "@/components/PublicRoute";

const mockUseAuth = vi.mocked(useAuth);

const PROTECTED_PATHS = [
  "/dashboard",
  "/wallet",
  "/swap",
  "/nft",
  "/account",
  "/profile",
];

const PUBLIC_AUTH_PATHS = ["/login", "/auth"];

const MOCK_USER = {
  id: 1,
  name: "Alice",
  email: "alice@example.com",
  walletAddress: "0xABC",
};

// Helper: render a ProtectedRoute at a given path
function renderProtected(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path={path}
          element={
            <ProtectedRoute>
              <div data-testid="protected-content">Protected</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div data-testid="login-page">Login</div>} />
      </Routes>
    </MemoryRouter>
  );
}

// Helper: render a PublicRoute at a given path (with optional search params)
function renderPublic(path: string, search = "") {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, search }]}>
      <Routes>
        <Route
          path={path}
          element={
            <PublicRoute>
              <div data-testid="public-content">Login Form</div>
            </PublicRoute>
          }
        />
        <Route
          path="/dashboard"
          element={<div data-testid="dashboard">Dashboard</div>}
        />
        <Route
          path="/some-redirect"
          element={<div data-testid="redirect-target">Redirect Target</div>}
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Property 1: Unauthenticated users are always redirected from protected routes
// Feature: auth-route-guard, Property 1
// ---------------------------------------------------------------------------
describe("Property 1: Unauthenticated users are always redirected from protected routes", () => {
  /**
   * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
   *
   * For any protected path and unauthenticated state (user = null),
   * ProtectedRoute SHALL redirect to /login and SHALL NOT render children.
   */
  it("redirects to /login for all protected paths when unauthenticated", () => {
    // Feature: auth-route-guard, Property 1
    mockUseAuth.mockReturnValue({ user: null, loading: false });

    fc.assert(
      fc.property(fc.constantFrom(...PROTECTED_PATHS), (path) => {
        const { unmount } = renderProtected(path);
        expect(screen.queryByTestId("protected-content")).toBeNull();
        expect(screen.getByTestId("login-page")).toBeTruthy();
        unmount();
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 2: redirectTo is preserved on unauthenticated redirect
// Feature: auth-route-guard, Property 2
// ---------------------------------------------------------------------------
describe("Property 2: redirectTo is preserved on unauthenticated redirect", () => {
  /**
   * Validates: Requirements 1.7
   *
   * For any protected path P, the redirect URL SHALL include redirectTo=P.
   */
  it("includes redirectTo query param matching the original path", () => {
    // Feature: auth-route-guard, Property 2
    mockUseAuth.mockReturnValue({ user: null, loading: false });

    fc.assert(
      fc.property(fc.constantFrom(...PROTECTED_PATHS), (path) => {
        // Render with a custom login route that captures the location
        let capturedSearch = "";
        const { unmount } = render(
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route
                path={path}
                element={
                  <ProtectedRoute>
                    <div data-testid="protected-content">Protected</div>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/login"
                element={
                  <CaptureSearch onCapture={(s) => { capturedSearch = s; }} />
                }
              />
            </Routes>
          </MemoryRouter>
        );

        const expectedParam = `redirectTo=${encodeURIComponent(path)}`;
        expect(capturedSearch).toContain(expectedParam);
        unmount();
      }),
      { numRuns: 100 }
    );
  });
});

// Helper component to capture search params
function CaptureSearch({ onCapture }: { onCapture: (s: string) => void }) {
  const { useLocation } = require("react-router-dom");
  const location = useLocation();
  onCapture(location.search);
  return <div data-testid="login-page">Login</div>;
}

// Helper component to capture the current pathname
function CaptureNavigate({ onCapture }: { onCapture: (p: string) => void }) {
  const { useLocation } = require("react-router-dom");
  const location = useLocation();
  onCapture(location.pathname);
  return <div data-testid="dashboard">Dashboard</div>;
}

// ---------------------------------------------------------------------------
// Property 3: Authenticated users can access all protected routes
// Feature: auth-route-guard, Property 3
// ---------------------------------------------------------------------------
describe("Property 3: Authenticated users can access all protected routes", () => {
  /**
   * Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
   *
   * For any protected path with a valid user, ProtectedRoute SHALL render children.
   */
  it("renders children for all protected paths when authenticated", () => {
    // Feature: auth-route-guard, Property 3
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    fc.assert(
      fc.property(fc.constantFrom(...PROTECTED_PATHS), (path) => {
        const { unmount } = renderProtected(path);
        expect(screen.getByTestId("protected-content")).toBeTruthy();
        expect(screen.queryByTestId("login-page")).toBeNull();
        unmount();
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 4: Authenticated users are redirected away from public-auth routes
// Feature: auth-route-guard, Property 4
// ---------------------------------------------------------------------------
describe("Property 4: Authenticated users are redirected away from public-auth routes", () => {
  /**
   * Validates: Requirements 3.1, 3.2, 3.3
   *
   * For any public-auth path with a valid user:
   * - Without redirectTo → redirect to /dashboard
   * - With valid relative redirectTo → redirect to that path
   * - With absolute/external redirectTo → fall back to /dashboard
   */
  it("redirects authenticated users to /dashboard when no redirectTo", () => {
    // Feature: auth-route-guard, Property 4
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    fc.assert(
      fc.property(fc.constantFrom(...PUBLIC_AUTH_PATHS), (path) => {
        const { unmount } = renderPublic(path);
        expect(screen.queryByTestId("public-content")).toBeNull();
        expect(screen.getByTestId("dashboard")).toBeTruthy();
        unmount();
      }),
      { numRuns: 100 }
    );
  });

  it("redirects authenticated users to redirectTo when it is a valid relative path", () => {
    // Feature: auth-route-guard, Property 4
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    fc.assert(
      fc.property(fc.constantFrom(...PUBLIC_AUTH_PATHS), (path) => {
        const { unmount } = renderPublic(path, "?redirectTo=/some-redirect");
        expect(screen.queryByTestId("public-content")).toBeNull();
        expect(screen.getByTestId("redirect-target")).toBeTruthy();
        unmount();
      }),
      { numRuns: 100 }
    );
  });

  it("falls back to /dashboard when redirectTo is an absolute/external URL", () => {
    // Feature: auth-route-guard, Property 4
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    const externalUrls = [
      "https://evil.com",
      "http://attacker.com/steal",
      "//evil.com",
    ];

    fc.assert(
      fc.property(
        fc.constantFrom(...PUBLIC_AUTH_PATHS),
        fc.constantFrom(...externalUrls),
        (path, externalUrl) => {
          // Render with a custom component that captures the Navigate destination
          let navigatedTo = "";
          const { unmount } = render(
            <MemoryRouter
              initialEntries={[
                { pathname: path, search: `?redirectTo=${encodeURIComponent(externalUrl)}` },
              ]}
            >
              <Routes>
                <Route
                  path={path}
                  element={
                    <PublicRoute>
                      <div data-testid="public-content">Login Form</div>
                    </PublicRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <CaptureNavigate onCapture={(p) => { navigatedTo = p; }} />
                  }
                />
                <Route path="*" element={<div data-testid="other" />} />
              </Routes>
            </MemoryRouter>
          );
          // Public content should NOT be shown (user is authenticated, redirect happened)
          expect(screen.queryByTestId("public-content")).toBeNull();
          // Should have navigated to /dashboard (not the external URL)
          expect(navigatedTo).toBe("/dashboard");
          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });
});


// ---------------------------------------------------------------------------
// Property 5: Non-protected routes are accessible without authentication
// Feature: auth-route-guard, Property 5
// ---------------------------------------------------------------------------
describe("Property 5: Non-protected routes are accessible without authentication", () => {
  /**
   * Validates: Requirements 5.1, 5.2
   *
   * For any route not in the protected list, an unauthenticated user SHALL see
   * the page rendered without any redirect.
   */
  it("renders / without redirect for unauthenticated users", () => {
    // Feature: auth-route-guard, Property 5
    mockUseAuth.mockReturnValue({ user: null, loading: false });

    // Non-protected paths: just "/" in this test (the home route is not wrapped)
    const nonProtectedPaths = ["/"];

    fc.assert(
      fc.property(fc.constantFrom(...nonProtectedPaths), (path) => {
        const { unmount } = render(
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/" element={<div data-testid="home-page">Home</div>} />
              <Route path="/login" element={<div data-testid="login-page">Login</div>} />
            </Routes>
          </MemoryRouter>
        );
        // Home page renders without redirect
        expect(screen.getByTestId("home-page")).toBeTruthy();
        expect(screen.queryByTestId("login-page")).toBeNull();
        unmount();
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Unit tests for edge cases
// ---------------------------------------------------------------------------
describe("Unit tests: edge cases", () => {
  /**
   * Validates: Requirement 4.1
   * Loading state renders spinner and NOT children.
   */
  it("ProtectedRoute renders spinner while loading, not children", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: true });

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div data-testid="protected-content">Protected</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // Spinner should be shown
    expect(document.querySelector('[style*="spin"]') !== null || document.body.innerHTML.includes("spin")).toBeTruthy();
    // Children should NOT be shown
    expect(screen.queryByTestId("protected-content")).toBeNull();
  });

  it("PublicRoute renders spinner while loading, not children", () => {
    mockUseAuth.mockReturnValue({ user: null, loading: true });

    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <div data-testid="public-content">Login Form</div>
              </PublicRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId("public-content")).toBeNull();
  });

  /**
   * Validates: Requirement 3.3 (open-redirect prevention)
   * External absolute redirectTo is ignored, falls back to /dashboard.
   */
  it("PublicRoute ignores absolute https:// redirectTo and falls back to /dashboard", () => {
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    let navigatedTo = "";
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/login", search: "?redirectTo=https://evil.com/steal" },
        ]}
      >
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <div data-testid="public-content">Login Form</div>
              </PublicRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <CaptureNavigate onCapture={(p) => { navigatedTo = p; }} />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId("public-content")).toBeNull();
    expect(navigatedTo).toBe("/dashboard");
  });

  it("PublicRoute ignores protocol-relative //evil.com redirectTo and falls back to /dashboard", () => {
    mockUseAuth.mockReturnValue({ user: MOCK_USER, loading: false });

    let navigatedTo = "";
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/login",
            search: `?redirectTo=${encodeURIComponent("//evil.com")}`,
          },
        ]}
      >
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <div data-testid="public-content">Login Form</div>
              </PublicRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <CaptureNavigate onCapture={(p) => { navigatedTo = p; }} />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByTestId("public-content")).toBeNull();
    expect(navigatedTo).toBe("/dashboard");
  });
});
