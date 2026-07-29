import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { api } from "@/lib/api";

export type UserRole = 
  | "SuperAdmin"
  | "Admin"
  | "FinanceAdmin"
  | "FinanceApprover"
  | "FinanceViewer"
  | "ProcurementManager"
  | "ProcurementApprover"
  | "ProcurementViewer"
  | "HRAdmin"
  | "HRViewer"
  | "Employee"
  | "DepartmentManager";

interface User {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
  employeeId?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
}

const initialState: AuthState = {
  user: null,
  loading: true,
};

function parseJwt(token: string): any {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
      state.loading = false;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    logout(state) {
      state.user = null;
      localStorage.removeItem("erp_token");
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    },
  },
});

export const { setUser, setLoading, logout } = authSlice.actions;

export const initializeAuth = () => async (dispatch: any) => {
  const token = localStorage.getItem("erp_token");
  if (token) {
    try {
      const decoded = parseJwt(token);
      if (decoded && decoded.exp * 1000 > Date.now()) {
        dispatch(
          setUser({
            id: decoded["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] || "",
            tenantId: decoded["tenant_id"] || "",
            email: decoded["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] || "",
            role: decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || "",
            employeeId: decoded["employee_id"],
          })
        );
        return;
      }
    } catch (e) {
      // Ignore parse errors
    }
    localStorage.removeItem("erp_token");
  }
  dispatch(setLoading(false));
};

export const login = (email: string, password: string) => async (dispatch: any) => {
  const res = await api.post("/auth/login", { Email: email, Password: password });
  const { token, tenantId, email: userEmail, role, employeeId } = res.data;
  localStorage.setItem("erp_token", token);

  const decoded = parseJwt(token);
  const userId = decoded?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] || "";

  dispatch(
    setUser({
      id: userId,
      tenantId,
      email: userEmail,
      role,
      employeeId,
    })
  );
};

export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectLoading = (state: { auth: AuthState }) => state.auth.loading;
export const selectHasRole = (state: { auth: AuthState }, roles: UserRole | UserRole[]) => {
  const user = state.auth.user;
  if (!user) return false;
  const roleArray = Array.isArray(roles) ? roles : [roles];
  return roleArray.some((r) => r.toLowerCase() === user.role.toLowerCase());
};

export default authSlice.reducer;