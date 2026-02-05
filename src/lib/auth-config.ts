// Allowed admin emails - only these users can access the admin portal
export const ALLOWED_ADMIN_EMAILS = [
  'tech@kyozo.com',
  'dev@kyozo.com', 
  'will@kyozo.com',
];

export function isAllowedAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return ALLOWED_ADMIN_EMAILS.includes(email.toLowerCase());
}
