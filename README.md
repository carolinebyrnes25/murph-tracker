# Murph Tracker

Murph is a well-known CrossFit workout. Run a mile, do 100 pull-ups, 200 push-ups and 300 squats, then run another mile. I built a training plan that breaks that goal into four phases and shows what to do each day.

### [Workout, progress and history](https://carolinebyrnes25.github.io/carolinebyrnes25/#murph)

The four phases are Foundation, Build, Prep and Peak. Logging sessions tells me whether I’m training often enough. Benchmarks tell me whether I’m getting stronger. I put the pace forecast above the next workout and gave benchmarks their own view. Each history entry expands to show what I did and how it felt.

<a href="https://carolinebyrnes25.github.io/carolinebyrnes25/#murph"><img src="https://raw.githubusercontent.com/carolinebyrnes25/carolinebyrnes25/main/docs/screens/workout.webp" width="30%" alt="Workout with a projected finish date"> <img src="https://raw.githubusercontent.com/carolinebyrnes25/carolinebyrnes25/main/docs/screens/progress.webp" width="30%" alt="Benchmark progress toward the next phase"> <img src="https://raw.githubusercontent.com/carolinebyrnes25/carolinebyrnes25/main/docs/screens/history.webp" width="30%" alt="History with an expanded workout"></a>

*Original app screens with a fictional training profile. The [hosted tracker](https://carolinebyrnes25.github.io/murph-tracker/) requires an approved account.*

[Explore the screen gallery without signing in](https://carolinebyrnes25.github.io/carolinebyrnes25/#murph)

## How it works

- **Plan.** The browser uses a target date, training frequency and logged sessions to display the next workout. The user records difficulty and notes after each session.
- **Save.** JavaScript modules update the local cache and sync the signed-in user’s log to Cloud Firestore. A cached copy lets the app display progress while the network catches up.
- **Share.** Approved training partners can see progress. Firestore rules limit writes to the owner of each log.

## Explore the code

| Area | Files |
| --- | --- |
| Workout rotation and session view | [Plan](js/plan.js) · [Workout](js/workout.js) |
| State and persistence | [Store](js/store.js) · [Firebase](js/firebase.js) |
| Goals and progress | [Inputs](js/inputs.js) · [Progress](js/progress.js) |
| Access and presentation | [Sign-in](js/auth.js) · [Styles](app.css) |
