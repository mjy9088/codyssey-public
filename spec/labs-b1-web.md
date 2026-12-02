<!-- akb-spec:format:v1 -->

# B1 browser labs: detailed assertions

Unreviewed extensions to [Portfolio](portfolio.md) and [Workshops](workshops.md). Evidence and decision questions: [labs review inventory](review-inventory-labs.md).

## B1-1 Portfolio

<!-- akb-spec:v1:labs-portfolio-startup -->
B1-1 must make the document usable before browser initialization: native section links remain available and contact submission remains disabled until its handler is attached. Failure to import the application module must not leave project content hidden behind an animation.
<!-- /akb-spec:v1:labs-portfolio-startup -->

<!-- akb-spec:v1:labs-portfolio-feed -->
The B1-1 browser feed must request public GitHub repository JSON without a credential, with an 8-second abort deadline covering the response body as well as headers. Completion or failure must release the request; malformed JSON is distinct from a failed transfer or non-success HTTP response.
<!-- /akb-spec:v1:labs-portfolio-feed -->

<!-- akb-spec:v1:labs-portfolio-feed-records -->
B1-1 must treat a non-array repository response as unusable. Within the first 100 records, missing or ill-typed required fields, unreadable timestamps, and rejected destinations must not consume display slots. A valid empty array or an all-valid fork-only response is empty; no selected projects with at least one rejected record is a data failure.
<!-- /akb-spec:v1:labs-portfolio-feed-records -->

<!-- akb-spec:v1:labs-portfolio-feed-order -->
B1-1 must preserve input order among equally recent accepted repositories before cutting the result to 12. Language options must be the unique sorted languages of that cut, with missing or blank language grouped under `Other`; filtering must not fetch again.
<!-- /akb-spec:v1:labs-portfolio-feed-order -->

<!-- akb-spec:v1:labs-portfolio-feed-labels -->
B1-1 must trim repository metadata before displaying it, reject an empty name, and cap accepted name, description and language at 100, 280 and 32 Unicode code points respectively. A blank description must be treated as absent.
<!-- /akb-spec:v1:labs-portfolio-feed-labels -->

<!-- akb-spec:v1:labs-portfolio-scroll -->
B1-1 must expose its back-to-top control to keyboard and accessibility navigation only beyond 300 pixels of scroll. Activation must focus main content without an intermediate focus scroll and return to the top, without smooth scrolling for reduced motion.
<!-- /akb-spec:v1:labs-portfolio-scroll -->

<!-- akb-spec:v1:labs-portfolio-delivery -->
The B1-1 native preview must serve a temporary copy of `index.html`, `css`, `js` and `images`, excluding dotfiles, symlinks and `.pem` and `.key` files from copied directories. It must listen on port 8000 and default to loopback when `COURSEWORK_LISTEN` is unset.
<!-- /akb-spec:v1:labs-portfolio-delivery -->

<!-- akb-spec:v1:labs-portfolio-delivery-compose -->
B1-1 Compose verification must keep its web service on the internal lab network without a host port. The explicit preview overlay must publish container port 8080, defaulting to `127.0.0.1:8080`, with `BIND_ADDRESS` and `PORT` as overrides.
<!-- /akb-spec:v1:labs-portfolio-delivery-compose -->

<!-- akb-spec:v1:labs-portfolio-delivery-pages -->
The standalone B1-1 Pages workflow must be manually dispatched. Its upload must contain the index, CSS, JavaScript and image trees and a `.nojekyll` marker, not the whole checkout. Pages and identity-token write permissions must be limited to the deployment job.
<!-- /akb-spec:v1:labs-portfolio-delivery-pages -->

## B1-2 Workshop planner

<!-- akb-spec:v1:labs-workshop-input -->
The B1-2 form must validate the trimmed title (3-80), summary (12-240), facilitator (2-60) and location (2-80), an ISO datetime in the schema's local-capable format, integer capacity from 1 to 80, and status `open`, `full` or `cancelled`. Validation must retain at most the first issue per recognized field, without saving an invalid draft.
<!-- /akb-spec:v1:labs-workshop-input -->

<!-- akb-spec:v1:labs-workshop-paging -->
The B1-2 schedule must filter by case-insensitive substring of title plus facilitator and exact status unless `all` is selected. It must count matches before slicing to four per page, reset to page one on a search or status change, and keep the displayed page within the new page count after a reload.
<!-- /akb-spec:v1:labs-workshop-paging -->

<!-- akb-spec:v1:labs-workshop-list-order -->
B1-2 must read the schedule in Firestore `startsAt` ascending order and retain that order while filtering and paging. An existing document returned by that query that fails decoding must cause a load failure instead of being rendered as a partial successful schedule.
<!-- /akb-spec:v1:labs-workshop-list-order -->

<!-- akb-spec:v1:labs-workshop-seed-batch -->
A single B1-2 sample-load attempt must write all five fixed workshops in a Firestore batch. It must not publish partial success or update the schedule as if the write succeeded when the batch is rejected.
<!-- /akb-spec:v1:labs-workshop-seed-batch -->

<!-- akb-spec:v1:labs-workshop-delete-notice -->
After successful deletion, B1-2 must return to the schedule and display a success notice for that navigation. Reloading the schedule must not redisplay the consumed notice.
<!-- /akb-spec:v1:labs-workshop-delete-notice -->

<!-- akb-spec:v1:labs-workshop-routing-mode -->
B1-2 must select hash routing only for `VITE_ROUTER_MODE=hash`; otherwise it must use browser history routing. Hash-routed builds must keep the host asset prefix outside the route fragment.
<!-- /akb-spec:v1:labs-workshop-routing-mode -->

<!-- akb-spec:v1:labs-workshop-emulator-mode -->
B1-2 must use Firebase emulators by default. In a browser on `localhost` or `127.0.0.1`, it must use that hostname, Auth port 9099 and Firestore port 8085. On the Compose browser origin it must use service `firebase`, on Auth port 9099 and Firestore port 8080. Explicit `VITE_USE_EMULATORS=false` must disable those connections.
<!-- /akb-spec:v1:labs-workshop-emulator-mode -->

<!-- akb-spec:v1:labs-workshop-delivery -->
B1-2 native verification must start Auth and Firestore in a fresh synthetic project with a dedicated home and without inherited cloud credentials. It must reject occupied expected ports, wait for local services before tests, and stop its process groups when verification finishes or is interrupted. An interrupted or failed suite must return nonzero.
<!-- /akb-spec:v1:labs-workshop-delivery -->

<!-- akb-spec:v1:labs-workshop-delivery-preview -->
The B1-2 preview overlay must expose app port 8088, Firestore port 8085 and Auth port 9099 only on host loopback. The default Compose lab must communicate through its own internal network without those host mappings.
<!-- /akb-spec:v1:labs-workshop-delivery-preview -->

<!-- akb-spec:v1:labs-firebase-consent -->
The B1-2 Firebase operator plan and apply must reject unknown or duplicate flags and require an explicit 6-30 character project ID and an explicit Firestore create location. Apply must additionally require an exact project-ID confirmation and acceptance of the shared demo policy; plan must reject those consent switches and perform no CLI calls or temporary writes.
<!-- /akb-spec:v1:labs-firebase-consent -->

<!-- akb-spec:v1:labs-firebase-cancel -->
The B1-2 operator must forward SIGINT or SIGTERM to an active Firebase subprocess, exit with the signal-derived status and remove its temporary configuration. Interruption during the Auth step must not proceed to Firestore rules publication.
<!-- /akb-spec:v1:labs-firebase-cancel -->

## Portfolio recovery and interaction details

<!-- akb-spec:v1:labs-portfolio-loading-gate -->
While B1-1 is loading repository data, the project region must be marked busy, the language selector disabled and Retry hidden. On a valid empty response the region must clear busy state, show an empty-account message and leave the selector disabled without exposing Retry.
<!-- /akb-spec:v1:labs-portfolio-loading-gate -->

<!-- akb-spec:v1:labs-portfolio-retry-focus-destination -->
A keyboard-initiated B1-1 project retry must move focus to the loading status. If focus is still there when the request settles, move it to the language selector on nonempty success or back to Retry on a load failure. Do not move focus after the visitor has moved it elsewhere.
<!-- /akb-spec:v1:labs-portfolio-retry-focus-destination -->

<!-- akb-spec:v1:labs-portfolio-project-dates -->
B1-1 repository cards must display the English abbreviated month and year in UTC, so an update near a UTC month boundary appears in the same month across visitor timezones. A missing or blank description must show the no-description fallback rather than an empty card description.
<!-- /akb-spec:v1:labs-portfolio-project-dates -->

<!-- akb-spec:v1:labs-portfolio-reveal-cleanup -->
B1-1 must release observation of project cards before removing them on a filter change. A card that has intersected at least 20 percent must be revealed once, then unobserved. With reduced motion or no IntersectionObserver, content must be visible without waiting for an observer callback.
<!-- /akb-spec:v1:labs-portfolio-reveal-cleanup -->

<!-- akb-spec:v1:labs-portfolio-theme-storage -->
B1-1 must read and write the explicit choice in `localStorage` key `portfolio-theme`; only exact `light` or `dark` values are choices. Browser security and quota errors must leave the current session usable without persistence; an invalid stored value must not suppress system preference.
<!-- /akb-spec:v1:labs-portfolio-theme-storage -->

<!-- akb-spec:v1:labs-portfolio-theme-disposal -->
Disposing the B1-1 theme controller must unsubscribe the system preference listener, remove its toggle handler, and hide the toggle. Later media-query events or toggle activations must not change theme through the disposed controller.
<!-- /akb-spec:v1:labs-portfolio-theme-disposal -->

<!-- akb-spec:v1:labs-portfolio-contact-feedback -->
B1-1 contact fields must validate on blur and revalidate on editing once touched. Edits must clear the previous submission banner. A valid nonblank email with a single-label domain is allowed; validation must not imply deliverability or trigger sending.
<!-- /akb-spec:v1:labs-portfolio-contact-feedback -->

## Workshop request ownership and operations

<!-- akb-spec:v1:labs-workshop-auth-owner -->
B1-2 must keep an observed authenticated user ready even if an older anonymous sign-in attempt subsequently rejects. Among retries only the latest active attempt may publish a failure. Unmount must unsubscribe from Auth and prevent obsolete attempts from changing the screen.
<!-- /akb-spec:v1:labs-workshop-auth-owner -->

<!-- akb-spec:v1:labs-workshop-auth-web-settings -->
B1-2 must classify invalid API key, app authorization and unauthorized-domain Firebase errors as site configuration failures, not generic network failures. The screen must show the owner-oriented web-settings guidance without relying on raw provider error text.
<!-- /akb-spec:v1:labs-workshop-auth-web-settings -->

<!-- akb-spec:v1:labs-workshop-query-owner -->
A B1-2 list or detail load must not show the previous authenticated user's results after an Auth transition. On changing the detail ID, the old workshop must not remain visible while the new one loads. Only the current request may publish a success or failure; a successful read of a nonexistent document must show missing, not malformed-data recovery.
<!-- /akb-spec:v1:labs-workshop-query-owner -->

<!-- akb-spec:v1:labs-workshop-form-defaults -->
A new B1-2 workshop form must start with capacity 12, status `open` and other fields blank. An edit must instead initialize from the selected workshop. The preview must follow unsaved form text without saving it.
<!-- /akb-spec:v1:labs-workshop-form-defaults -->

<!-- akb-spec:v1:labs-workshop-save-ownership -->
While a B1-2 save is pending, form fields, submit and local Cancel must be disabled. A rejected write must re-enable the form and retain the draft. Leaving the form before completion must suppress navigation and local result updates from that save, without promising cancellation of the underlying write.
<!-- /akb-spec:v1:labs-workshop-save-ownership -->

<!-- akb-spec:v1:labs-workshop-delete-confirmation -->
B1-2 must not delete on the first Delete activation. Keep Workshop must close confirmation without a write. While deletion is pending, Edit, Delete, Delete Permanently and Keep Workshop must be disabled; a completion after leaving that detail must not navigate the new screen.
<!-- /akb-spec:v1:labs-workshop-delete-confirmation -->

<!-- akb-spec:v1:labs-firebase-webapp-preflight -->
Before B1-2 Firebase apply creates its temporary configuration or requests any deployment, the requested project must report at least one Web App with a nonempty app ID. A failed or malformed listing or an app list without such an entry must stop apply without creating a Web App automatically.
<!-- /akb-spec:v1:labs-firebase-webapp-preflight -->

<!-- akb-spec:v1:labs-firebase-login-store -->
The B1-2 Firebase operator must accept only an accessible dedicated credential directory owned by its current user with mode 0700. An apply login must have both a nonblank account email and a nonblank refresh credential in that store. Invalid JSON must report a fixed recovery message, not print the secret-bearing input or fall back to ambient login.
<!-- /akb-spec:v1:labs-firebase-login-store -->
