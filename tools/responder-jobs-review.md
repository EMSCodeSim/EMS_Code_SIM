# Colorado Responder Jobs review
Open jobs need a role-specific employer or authorized hiring partner page, an
active application path, and a Colorado location. One requisition per row; search
and social posts are leads, not a substitute for the official announcement.
Keep employer-wide interest forms and unconfirmed leads off the active list.
Use exact posting URLs or requisition IDs to avoid counting duplicates.

1. Start each review with already-approved rolling listings. Recheck the
   role and the application control, not just the HTTP status. A cached
   description, soft-404, generic search page, or missing Apply control
   isn't confirmation by itself. Some applicant systems expose live job and
   apply status in public page data even when the HTML is a shell.
2. Review before the freshness cutoff: three Denver calendar days when no
   deadline is stated, seven for explicit continuous/until-filled language.
   Refresh a listing only if the original role is still accepting applications.
   Record the real deadline text; use `closesAt` with the UTC offset when the
   source gives a time. Never guess a time, closing date, vacancy count or pay.
3. If an official page confirms removal, mark the record closed. If the source
   is temporarily blocked, leave the last verification unchanged. For recruitment
   partners such as National Testing Network, prefer the individual announcement
   over the search index. If published pay conflicts, omit the figure.
4. Check Colorado GovernmentJobs, individual district pages/NTN announcements,
   employer feeds such as AMR/GMR, Falck OnShift, Apex Lever, UCHealth and
   Denver Health. Use Indeed and public social posts to discover smaller
   agencies, then verify at the source.
5. Run `node tools/test-jobs-filter.js` plus the site build. After release, check
   /jobs/ at the current Denver time. Report actual visible postings, not the
   number of records in jobs.json.
