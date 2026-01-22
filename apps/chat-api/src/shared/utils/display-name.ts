export function getFirstName(name: string): string {
  return name.split(' ')[0];
}

export function getDisplayName(params: {
  preferredName: string | null;
  fullLegalName: string | null;
  firstName: string | null;
  lastName: string | null;
}): string {
  const { preferredName, fullLegalName, firstName, lastName } = params;
  if (preferredName?.trim()) {
    return preferredName.trim();
  }

  const nameParts = [firstName, lastName]
    .filter(Boolean)
    .map((n) => n!.trim())
    .filter((n) => n.length > 0);

  if (nameParts.length > 0) {
    return nameParts.join(' ');
  }

  if (fullLegalName?.trim()) {
    return fullLegalName.trim();
  }

  // Fallback
  return 'Unknown User';
}
