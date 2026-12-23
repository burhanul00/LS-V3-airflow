# LS-V3-airflow
Cellmatic LS V3 airflow simulation

[Engineering journal](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/) · [Whole LS viewer](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/rpm?rpm=6&pair=NU&dir=ccw&view=all) · [Upward vs down-left behind the scanner](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/rpm?rpm=6&pair=UT&dir=ccw&view=scanner) · [Adjustable vane concept](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/rpm#collar)

## Final design recommendation

**Prototype counterclockwise rotation with two removable 20° upward vanes at the lower inlet.** Evaluate 5–6 rpm viewed from above, subject to drive limits and clearance. Keep the open inlet as a control. The recommendation targets a more even distribution of air speeds and stronger low-speed pockets behind the scanner.

[Decision and evidence](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/#decision) · [Interactive speed variation chart](https://labware-storage-v3-airflow.formulatrix-5041.chatgpt.site/rpm?rpm=6&dir=ccw&pair=NU&metric=cv#scanner) · [All 39 results](docs/rpm-distribution.csv)

| Empty carousel | Volume below 10 mm/s | Speed CV | Marker left at 5 s |
|---|---:|---:|---:|
| Stopped, open | 35.7% | 3.10 | 5.91% |
| Stopped, upward | 37.2% | 2.71 | 9.57% |
| 6 rpm CCW, open | 6.2% | 1.34 | 4.90% |
| 6 rpm CCW, upward | 6.3% | 1.08 | 7.85% |

Rotation accounts for the reduction in slow-air volume. At 6 rpm, adding upward vanes reduced speed variation by 19% and increased rear-gap P10 by 53% relative to the open inlet. The combined case ranked first on both speed uniformity and weaker-gap P10. The difference from the next case in uniformity is small. The open inlet gave faster local clearing, so use a removable pair until tests confirm the benefit with representative loads.

The speed coefficient of variation (CV) is the spatial standard deviation of air speed divided by mean speed. Lower is more uniform. Each result averages the saved cv column in [time histories](docs/rpm-traces.csv) over 5.25 through 10.25 s. Percent changes use unrounded values. The nominal 5–6 rpm range is based on 70.3 and 69.9 mm/s rear P10 with upward vanes. Verify installed flow, pressure drop and scanner gaps before release.

## Scanner comparison

The 39 runs cover an empty carousel with 12 caddies, a closed door and an assumed 5 L/s through the lower inlet to the upper return. Each inlet has a stopped reference and both directions from 1 to 6 rpm. Rotation direction is viewed from above.

| 6 rpm counterclockwise | Cover P10 (mm/s) | Rear P10 (mm/s) | Air marker left after 5 s | Cabinet below 10 mm/s |
|---|---:|---:|---:|---:|
| Open | 52.7 | 45.7 | 4.90% | 6.16% |
| Upward 20° | 48.8 | 69.9 | 7.85% | 6.32% |
| Down-left 12° | 38.5 | 59.3 | 11.61% | 6.49% |

P10 tracks slower air in each gap. At each instant, 10% of sampled air moves at or below this speed. The table averages 41 samples from 5.25 through 10.25 seconds. The marker starts in both gaps and can return. The lower the percentage remaining, the faster the modeled local clearing.

The upward pair gave the highest weaker-gap P10 at 6 rpm counterclockwise. The open inlet at the same speed cleared the marker fastest. The down-left pair left a slower pocket by the cover. It changes both tilt and direction. The separate adjustable diagram previews geometry only.

## Run the website

Serve the docs directory with a static HTTP server, for example `python3 -m http.server 8000 --directory docs`. Open [the local viewer](http://localhost:8000/rpm.html) in a current browser with support for DecompressionStream. No build is required. The journal also links to the earlier loaded reference, single vane-direction trials and 1 rpm studies.

- [Case summary](docs/rpm-summary.csv) contains all 39 cases in mm/s and percent.
- [Time histories](docs/rpm-traces.csv) contain 3,237 sampled records. Velocities are m/s and tag and slow-air columns are fractions.
- [Viewer](docs/rpm.js) selects precomputed velocity fields, renders synchronized animations and plots metrics. The STEP-derived overlay and compressed fields are visualization assets.
- Case prefixes N, U and T denote open, upward and down-left. A and C mean counterclockwise and clockwise. The suffix 0 marks stopped. A missing speed digit on a moving case means 1 rpm.

## Scope

A stationary OpenFOAM inlet field constrains a reduced 3D transient projection model with immersed moving geometry. The 0.5 s acceleration ramp is included in each 10.25 s run. Check the journal for mesh warnings, time-step checks and simplifications. The displayed speeds are modeled scenarios. Motor limits, sustained operation, physical airflow and sterilization efficacy have not been validated. This repository contains the published site and results. Original CAD, working solver inputs and checkpoints are excluded.
