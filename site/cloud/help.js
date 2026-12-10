// Public, source-reviewed Issue #37 help content. No account data or third-party requests.
export const WALKTHROUGH_VIDEO='/media/first-shot-walkthrough.mp4';
export const WALKTHROUGH_CAPTIONS='/media/first-shot.en.vtt';
export const WALKTHROUGH_POSTER='/media/first-shot-poster.svg';
export const WALKTHROUGH_SHA256='8fd97805543d28578ee7a0622c46b44fd3242b407745b6776d42dcec5126aec9';
export function walkthroughMarkup(){
 return [
"<section class=\"help-walkthrough\" aria-label=\"First espresso shot video\">",
"<p class=\"helper help-lead\">A guided first shot, from installing the Web App through reviewing the next recommendation. About 2 minutes 11 seconds.</p>",
"<figure class=\"help-video-frame\">",
"<video data-walkthrough-player controls playsinline preload=\"metadata\" width=\"1600\" height=\"900\" aria-label=\"The Dial In Collective first espresso shot walkthrough\" poster=\"/media/first-shot-poster.svg\">",
"<source src=\"/media/first-shot-walkthrough.mp4\" type=\"video/mp4\">",
"<track kind=\"captions\" srclang=\"en\" label=\"English captions\" src=\"/media/first-shot.en.vtt\">",
"Your browser does not support video playback. Use the written guide below.",
"</video>",
"<figcaption class=\"helper\">Follow the steps at your own pace.</figcaption>",
"</figure>",
"<p class=\"help-video-error helper\" data-walkthrough-error role=\"status\" hidden>Video is unavailable. Check your connection or use the written guide below.</p>",
"<div class=\"help-actions\"><button type=\"button\" class=\"secondary full\" data-action=\"getting-started-guide\">Read Getting Started Guide</button>",
"<a class=\"help-transcript-link\" href=\"/media/first-shot-transcript.txt\" download>Download video transcript</a></div>",
"<details class=\"help-transcript\"><summary>Transcript and accessible alternative</summary>",
"<ol><li>Add the app to your Home Screen using the written guide.</li><li>Sign in to your administrator-approved account.</li><li>Set up your espresso equipment.</li><li>Add your coffee and review its source details.</li><li>Choose a starting shot style.</li><li>Record the measurements you actually took.</li><li>Rate all five taste scales.</li><li>Save the shot and review one suggested next change.</li><li>All five green ratings indicate Dialed In.</li><li>Explore saved Shot History.</li></ol>",
"</details></section>",
 ].join('');
}

/* Public, fixed markup; admission is handled by CloudApp before this route. */
export function firstSetupWelcomeMarkup(){
 return [
  '<section class="welcome onboarding-welcome" aria-labelledby="onboarding-title">',
  '<ol class="onboarding-progress" aria-label="Onboarding progress">',
  '<li class="onboarding-step onboarding-complete"><span class="onboarding-step-number" aria-hidden="true">✓</span>Account</li>',
  '<li class="onboarding-step onboarding-current" aria-current="step"><span class="onboarding-step-number" aria-hidden="true">2</span>Welcome</li>',
  '<li class="onboarding-step"><span class="onboarding-step-number" aria-hidden="true">3</span>Setup</li>',
  '</ol>',
  '<p class="onboarding-eyebrow">Getting Started</p>',
  '<h2 id="onboarding-title">Welcome to The Dial In Collective.</h2>',
  '<p class="onboarding-lead">Before setting up your equipment, watch a quick walkthrough or explore our written guide. Both will help you get started with your first shot.</p>',
  '<figure class="onboarding-video-card">',
  '<video data-onboarding-player controls playsinline preload="metadata" width="1600" height="900" aria-label="First Shot Walkthrough" poster="'+WALKTHROUGH_POSTER+'">',
  '<source src="'+WALKTHROUGH_VIDEO+'" type="video/mp4">',
  '<track kind="captions" srclang="en" label="English captions" src="'+WALKTHROUGH_CAPTIONS+'">',
  'Your browser does not support video playback. Use the written guide below.',
  '</video>',
  '<figcaption class="onboarding-video-caption"><span class="onboarding-media-icon" aria-hidden="true">▶</span><span><strong>First Shot Walkthrough</strong><small>2 min 11 sec</small></span></figcaption>',
  '</figure>',
  '<p class="onboarding-video-error" data-onboarding-error role="status" hidden>Video unavailable. Check your connection or use the written guide below.</p>',
  '<a class="onboarding-transcript" href="/media/first-shot-transcript.txt" download>Download video transcript</a>',
  '<button type="button" class="onboarding-guide-button" data-action="getting-started-guide"><span class="onboarding-media-icon" aria-hidden="true">▤</span><span class="onboarding-guide-copy"><strong>Read Getting Started Guide</strong><small>Six steps, from setup to recommendation</small></span><span class="onboarding-chevron" aria-hidden="true">›</span></button>',
  '<div class="onboarding-return-note"><span class="onboarding-info-icon" aria-hidden="true">i</span><p>Tap the <strong>Settings</strong> gear icon in the top-right corner of the app to reference these again</p></div>',
  '<div class="onboarding-next"><button type="button" class="primary full onboarding-setup-button" data-action="new-setup">Set Up My Workspace <span aria-hidden="true">→</span></button></div>',
  '</section>'
 ].join('');
}

export function gettingStartedMarkup(){
 return `<section class="help-guide" aria-label="Getting started with espresso">
 <p class="help-lead">Set up your equipment, log and rate a shot, and discover what to try next.</p>
 <section class="help-install" aria-labelledby="help-install-title"><p class="help-kicker">Start here · Web App</p><h3 id="help-install-title">Add to your Home Screen</h3><p>Open <strong>app.dialincollective.com</strong> on your phone. You can launch it like an app rather than opening a browser each time.</p>
 <div class="help-platforms"><section class="help-platform" aria-labelledby="help-ios-title"><h4 id="help-ios-title">iPhone</h4><p class="help-kicker">Safari</p><ol><li>Tap <strong>Share</strong> (or <strong>More → Share</strong>).</li><li>Tap <strong>Add to Home Screen</strong>.</li><li>Enable <strong>Open as Web App</strong>, if shown.</li><li>Tap <strong>Add</strong>.</li></ol></section><section class="help-platform" aria-labelledby="help-android-title"><h4 id="help-android-title">Android</h4><p class="help-kicker">Chrome</p><ol><li>Tap the <strong>three-dot menu</strong>.</li><li>Tap <strong>Add to home screen</strong>.</li><li>Choose <strong>Install</strong> (or <strong>Create shortcut</strong>).</li><li>Follow the on-screen prompts.</li></ol></section></div>
 <p class="helper">Open the new Dial In Collective icon on your Home Screen and sign in if prompted. Menu labels may differ by device or browser version; a shortcut may open in the browser.</p></section>
 <section class="help-guide-media" aria-labelledby="help-guide-video-title"><h3 id="help-guide-video-title">First Shot Walkthrough</h3><figure class="help-video-frame"><video data-guide-player controls playsinline preload="metadata" width="1600" height="900" aria-label="First Shot Walkthrough" poster="${WALKTHROUGH_POSTER}"><source src="${WALKTHROUGH_VIDEO}" type="video/mp4"><track kind="captions" srclang="en" label="English captions" src="${WALKTHROUGH_CAPTIONS}">Your browser does not support embedded video playback. Use the written steps below.</video><figcaption class="helper">2 min 11 sec · Follow the steps below at your own pace.</figcaption></figure><p class="helper" data-guide-error role="status" hidden>Video unavailable. You can follow the written steps below.</p><a class="help-transcript-link" href="/media/first-shot-transcript.txt" download>Download video transcript</a></section>
 <p class="helper">After email verification and your administrator's approval, the Welcome screen offers this guide and the first-shot walkthrough before your first setup. Tap the Settings gear in the top-right corner to reference them again under Help &amp; Getting Started.</p>
 <h3>Six steps to your first shot</h3>
 <ol class="help-steps"><li><h3>Create an account or sign in</h3><p>Already have an account? Choose <strong>Sign In</strong>. New here? Select <strong>Create An Account</strong>, verify your email, then sign in. After verification, <strong>Account Approval Pending</strong> appears until an administrator approves your request. Select <strong>Check Approval Status</strong> to refresh access.</p><p>Once admitted, you'll see Welcome if you don't have a setup. If your request is declined, contact support if you believe this is a mistake. Never share your password or confirmation link.</p></li>
 <li><h3>Set up your equipment</h3><p>Choose <strong>Set Up My Workspace</strong>. Enter:</p><ul><li><strong>Setup Name</strong> (e.g., Home).</li><li><strong>Basket Dose (g)</strong> — your basket's usual dose.</li><li><strong>Finest Espresso Setting</strong> and <strong>Coarsest Espresso Setting</strong> — your actual espresso grinder range, not its full adjustment range. The finest number must be below the coarsest number.</li></ul><p>Expand <strong>Equipment Details (Optional)</strong> to add Machine, Grinder, Burr Set and Basket Model. Choose <strong>Create Setup</strong>. Open <strong>Settings → Advanced Setup Options</strong> for optional brew temperature tracking, temperature units and slow feeding.</p></li>
 <li><h3>Add a coffee</h3><p>Choose <strong>Add Coffee</strong>. Enter the coffee name and roaster. Optionally paste the official <strong>Roaster Page URL</strong> and choose <strong>Autofill From URL</strong>. Review the roast, origin, process, tasting notes and any conflicts against the actual coffee; correct mistakes and leave uncertain fields blank. Select <strong>Add Coffee</strong>.</p><p class="help-approval-note">New, distinct coffees are automatically approved after duplicate and conflict checks. If the identity needs clarification, the coffee remains Pending and you can still log private shots.</p></li>
 <li><h3>Choose a shot style</h3><p>Open the coffee card. Review the <strong>Starting Recommendation</strong> or one-time <strong>Starting Shot Style</strong>. Use <strong>Change Style</strong> if you prefer another approach: Traditional, Turbo, Fast-Flow, Ristretto or Lungo. These are starting guidelines, not pass/fail rules.</p></li>
 <li><h3>Log and rate the shot</h3><p>Choose <strong>Log A Shot</strong> or <strong>Log First Shot</strong> and record your actual measurements:</p><ul><li><strong>Dose (g)</strong> — coffee in.</li><li><strong>Yield (g)</strong> — espresso out.</li><li><strong>Time (s)</strong> — shot duration.</li><li><strong>Grind Setting</strong> — the setting you used.</li></ul><p>Yield and time begin blank. Dose or grind may reuse a previous measurement. <strong>Use Recommendation</strong> copies a suggested setting only when selected.</p><p>Under <strong>How did it taste?</strong>, select a rating for all five: Extraction, Body, Clarity, Sweetness and Astringency / Dryness. Notes (private) and optional tracked temperature are not required.</p></li>
 <li><h3>Save and get your next recommendation</h3><p>Select <strong>Save Shot &amp; Get Suggestion</strong>. The logging sheet closes and the expanded coffee card shows <strong>Next Shot Recommendation</strong> or <strong>Shot Feedback</strong>. Try one intentional adjustment or make your own choice, then log the next shot. Time and taste are measurements, not settings the app can change for you.</p><p>Open <strong>Shot History</strong> to inspect your earlier measurements and ratings.</p></li></ol>
 <section class="help-dialed" aria-labelledby="help-dialed-title"><h3 id="help-dialed-title">When is a shot Dialed In?</h3><p>All five taste choices must be green. Selected choices also display a checkmark, so color is not the only cue.</p><table class="help-ratings"><thead><tr><th scope="col">Taste rating</th><th scope="col">Preferred selection</th></tr></thead><tbody><tr><td>Extraction</td><td>✓ Balanced</td></tr><tr><td>Body</td><td>✓ Balanced</td></tr><tr><td>Clarity</td><td>✓ Distinct</td></tr><tr><td>Sweetness</td><td>✓ Exceptional</td></tr><tr><td>Astringency / Dryness</td><td>✓ None</td></tr></tbody></table><p>All other saved shots remain in your history. An unusual but plausible time or ratio does not disqualify a successful shot.</p></section>
 <h3>Explore more</h3>
 <details class="help-more"><summary>Review and edit Shot History</summary><p>Open Shot History inside a coffee card. Expand a saved shot for its measurements, ratings, notes and radar chart. Choose Edit when available. Make Current Recipe can select an eligible previously successful shot on your current setup without deleting other shots.</p></details>
 <details class="help-more"><summary>Slow Feed, temperature and setup switching</summary><p>Go to <strong>Settings → Advanced Setup Options</strong>, enable Track Slow Feeding or Track Brew Temperature, then choose Save Advanced Options. Slow Feed may require a different grind setting. Select your setup name near the top of Coffees to switch equipment.</p></details>
 <details class="help-more"><summary>Community and privacy</summary><p>Starting Recommendations are estimates, not your measurements. Community shows eligible, validated, anonymized Dialed In observations when online, not other members' private notes. Authorized administrators may review account-linked records and notes separately.</p></details>
 <details class="help-more"><summary>Offline logging and Cloud Sync</summary><p>Previously admitted, locally recognized accounts can log personal shots offline. Adding coffees, source checks and Community need an internet connection. Watch Synced, Offline and Pending, and open Cloud Sync Details to inspect unfinished changes before clearing browser storage.</p></details>
 <details class="help-more"><summary>Missing coffee details</summary><p>Open Coffee Details. Do not guess missing or conflicting facts. If a coffee remains Pending because its identity is unclear, follow the available match or approval prompts. You can keep logging private shots in the meantime.</p></details>
 <h3>If you get stuck</h3><ul class="help-trouble"><li>Can't find Log A Shot? Open the coffee card first.</li><li>Can't add a coffee? Reconnect to the internet.</li><li>Shot won't save? Check dose, yield, time, grind and all five ratings.</li><li>Access denied? Reconnect and sign in; new accounts need email verification and approval.</li><li>Something didn't sync? Check Cloud Sync Details for pending changes.</li></ul><p class="help-support">Need help? <a href="mailto:support@dialincollective.com">support@dialincollective.com</a>. Describe what happened, but never share passwords, authentication links or private account information in screenshots.</p><p class="helper"><strong>Find this guide and the walkthrough again:</strong> Settings → Help &amp; Getting Started.</p></section>`;
}
