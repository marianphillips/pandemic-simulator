# How the model works

The app divides the UK into 359 council areas and moves forward one day at a time. Everyone is in one of four groups: susceptible, exposed (infected but not yet infectious), infectious, or recovered. Chance decides how many people move between groups each day, so two runs with the same settings differ.

## Who infects whom

- Half of each person's contacts happen in their home area. The other half happen where they spend the day, using 2011 commuting patterns.
- People with symptoms stay in their home area. People without symptoms keep commuting. This is the only effect of the "Cases without symptoms" setting in this version.
- 0.5% of contacts happen on occasional trips to anywhere in the UK. This links places that few people commute between.
- Transmission peaks in mid-January and is lowest in mid-July. R0 is the average over the year.

The two contact shares and the strength of the seasons are assumptions, not measured values.

## Starting values

| | Covid-like | Flu-like | Measles-like |
|---|---|---|---|
| R0 | 3.0 | 1.5 | 15 |
| Without symptoms | 35% | 16% | 5% |
| Days before infectious | 2.5 | 1.4 | 10 |
| Days infectious | 2.5 | 1.4 | 8 |
| Seasonal strength | 10% | 15% | 10% |

- **Covid-like:** a [review of early studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC9832936) put R0 at 2.99. The two durations are set so that infections are about 5 days apart, matching the 4.95 days in [this review](https://bmcmedicine.biomedcentral.com/counter/pdf/10.1186/s12916-023-03070-8.pdf). The 35% is an assumption within the 25.6% to 51.7% the first review reports for no or mild symptoms.
- **Flu-like:** a [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4169819/) put the 2009 pandemic at 1.46, with infections 2.8 days apart. [Outbreak studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC4586318) found 16% had no symptoms, although blood-test studies suggest far more.
- **Measles-like:** the timings are simplified from the [UKHSA Green Book](https://assets.publishing.service.gov.uk/media/69dcf3806b695d635c34dccc/UKHSA_Green_Book_on_Measles_2_4_26.pdf), which says people are infectious from four days before the rash to four days after. R0 of 15 is the middle of the commonly quoted 12 to 18, and 5% is an assumption.

## Limits

- Nobody starts immune. This matters most for measles, because most people in the UK are vaccinated.
- Nobody changes their behaviour, and there are no vaccines, lockdowns or other measures yet.
- Deaths, hospitals and the economy are not included yet.
- Age is not included. Everyone is equally likely to catch and spread the disease.
- People who recover cannot be infected again.
- Results have not been compared with a real outbreak.
