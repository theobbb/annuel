type Membership = { student?: string; expand?: { role?: { name?: string } } };

export function member_roles_by_student(members: Membership[]): Map<string, string[]> {
	const roles = new Map<string, string[]>();
	for (const member of members) {
		const name = member.expand?.role?.name?.trim();
		if (!member.student || !name) continue;
		const existing = roles.get(member.student) ?? [];
		if (!existing.includes(name)) existing.push(name);
		roles.set(member.student, existing);
	}
	return roles;
}
