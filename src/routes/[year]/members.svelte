<script lang="ts">
	import { page } from '$app/state';
	import type { MemberRolesRecord, MembersRecord, StudentsRecord } from '$lib/pocketbase.types';
	import FaceCard from '$lib/ui/components/face-card.svelte';
	import StudentCard from '$lib/ui/components/student/student-card.svelte';

	type MembersRecordExpanded = MembersRecord & {
		expand: {
			student?: StudentsRecord;
		};
	};
	const members: MembersRecordExpanded[] = $derived(page.data.members);
	const member_roles: MemberRolesRecord[] = $derived(page.data.member_roles);

	const groups: { role: MemberRolesRecord; children: MembersRecordExpanded[] }[] = $derived.by(
		() => {
			return member_roles
				.map((role) => ({
					role,
					children: members.filter((program) => program.role === role.id)
				}))
				.filter((g) => g.children.length);
		}
	);
</script>

<div id="equipe" class="scroll-mt-32 pb-2 text-center text-2xl uppercase">
	Équipe <span>{page.params.year}</span>
</div>
<div class="mb-8">
	<div
		class="grid grid-cols-4 gap-2 text-sm **:leading-tight! max-sm:text-xs md:grid-cols-9 lg:gap-3"
	>
		{#each groups as { role, children }, i}
			{#each children as member}
				<StudentCard student={member?.expand?.student} subtitle={role.name} />
				<!-- <div>
					<div>
						<FaceCard student={member?.expand?.student} />
					</div>
					<h2 class="mt-1 text-balance">
						{#if member?.expand?.student?.id}
							<a
								href="/{page.params.year}/finissant-es/{member?.expand?.student?.slug || member?.expand?.student?.id}"
								class="group no-hover relative block text-base"
							>
								{member.name}
								<div
									class="pointer-events-none absolute top-0 right-6 bottom-0 flex translate-x-full translate-y-px items-center justify-end"
								>
									<div
										class="ease icon-[ri--arrow-right-long-line] -translate-y-px text-right transition duration-200 not-group-hover:-translate-x-4 not-group-hover:opacity-0"
									></div>
								</div>
							</a>
						{:else}
							<div>
								{member.name}
							</div>
						{/if}
					</h2>
					<div class="text-sm text-muted">{role.name}</div>
				</div> -->
			{/each}
			<!-- <h2><div class="invisible" aria-hidden="true">*</div></h2> -->
		{/each}
	</div>
</div>

<!-- <div class="border-b- mt-24 pb-12 text-center leading-tight">
	Merci à toutes les personnes qui ont contribué <br /> de près ou de loin à ce projet, par leur
	regard,<br /> leurs idées et leur présence.
</div> -->
