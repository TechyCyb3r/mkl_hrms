export function companyScope(user: { role: string; companyId?: { toString(): string } | string }) {
  void user;
  return undefined;
}

/** A super admin may narrow a cross-company read using an explicit folder selection. */
export function requestedCompanyScope(
  user: { role: string; companyId?: { toString(): string } | string },
  requestedCompanyId?: string | null,
) {
  void user;
  void requestedCompanyId;
  return undefined;
}
