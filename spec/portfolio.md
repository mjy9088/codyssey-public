<!-- akb-spec:format:v1 -->

# B1-1 developer portfolio

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:portfolio-static-content -->
The portfolio must keep its semantic content, local assets, and section links usable on desktop and mobile, including when JavaScript is disabled or initialization fails.
<!-- /akb-spec:v1:portfolio-static-content -->

<!-- akb-spec:v1:portfolio-navigation -->
The portfolio navigation must be keyboard operable and close its compact menu on Escape or selection. Scroll controls must reflect the viewport state.
<!-- /akb-spec:v1:portfolio-navigation -->

<!-- akb-spec:v1:portfolio-motion -->
Portfolio reveals must respect reduced motion. With normal motion, a revealed project card must retain its own hover and keyboard feedback without interfering with section links.
<!-- /akb-spec:v1:portfolio-motion -->

<!-- akb-spec:v1:portfolio-theme -->
The portfolio must follow system color preference until a valid explicit light or dark choice is made. An explicit choice must win over later system changes and survive reload when storage is available; a storage failure must not disable theming.
<!-- /akb-spec:v1:portfolio-theme -->

<!-- akb-spec:v1:portfolio-project-selection -->
The portfolio must read public GitHub project data, inspect at most 100 records, exclude forks, and select at most 12 repositories ranked by last update. The language filter must operate on those selected projects.
<!-- /akb-spec:v1:portfolio-project-selection -->

<!-- akb-spec:v1:portfolio-project-safety -->
The portfolio must present GitHub metadata as text rather than markup and exclude invalid project destinations rather than rendering them as links.
<!-- /akb-spec:v1:portfolio-project-safety -->

<!-- akb-spec:v1:portfolio-project-retry -->
The portfolio must distinguish loading, empty results, and failures. Network, HTTP, payload and timeout failures must offer retry; a resolved retry must not steal focus if the visitor has moved elsewhere.
<!-- /akb-spec:v1:portfolio-project-retry -->

<!-- akb-spec:v1:portfolio-contact -->
The portfolio contact demo must validate name, email, and message, direct focus to the first invalid field on submission, and send no message. A valid submission must tell the visitor that nothing was submitted.
<!-- /akb-spec:v1:portfolio-contact -->
