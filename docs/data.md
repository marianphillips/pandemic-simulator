# Where the data comes from

All three sources are free to reuse under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

| Data | Source |
|---|---|
| Boundaries | [ONS, Local Authority Districts, December 2025, ultra generalised](https://ckan.publishing.service.gov.uk/dataset/d6c2a698-7cf8-4c12-aad5-4ee4fb47154c) |
| Population | ONS mid-2025 estimates, from [Nomis](https://nmprod.dur.ac.uk/) |
| Commuting | 2011 Census table [WU03UK](https://nmprod.dur.ac.uk/census/2011/wu03uk), from Nomis |

Source: Office for National Statistics licensed under the Open Government Licence v.3.0.
Contains OS data © Crown copyright and database right 2025.

## Adjustments

- 2011 commuting is used because lockdown distorted the 2021 figures.
- Councils that have merged since 2011 are added together to match today's map.
- Northern Ireland's 26 old districts are grouped into today's 11. A few parts of the old districts, mainly in Castlereagh and Lisburn, went to a different new district, so commuting there is approximate.
- The commuting table combines Westminster with the City of London, and Cornwall with the Isles of Scilly, so the map does too. That is why there are 359 areas, not 361.
- Commuters whose workplace is not a UK council area are treated as staying in their home area.
- Commuter numbers have not been scaled up for population growth since 2011, so travel is slightly understated.

`python tools/build_data.py` downloads the sources again and rebuilds the files.
