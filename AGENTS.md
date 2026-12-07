<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Grade-wide quiz controls update the existing course assessment rows in a single request, scoped by grade and period; this preserves shared classroom scheduling and avoids a parallel legacy exam configuration.
- Keep structured lesson resources in curriculum unit lesson slots and render them through the shared LessonDetails component so student and teacher views show the same definitions, example, and video.

- Keep the educational spaces in separate routes; the existing secondary-school portal lives at /bachillerato, while new catalogs must not reuse its course records or expose its calendars.

- Share presentation-only space hero, catalog imagery and tool marks through space-visuals; keep academic data and access controls outside visual components to preserve classroom behavior during restyling.
- Define the primary course/period catalog in learning-spaces and render it with PrimaryGradeCourses; keep this pending-content structure independent of secondary-school records and scheduling.
