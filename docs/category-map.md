# MLIT indoor map category mapping

Sources (verified against public MLIT indoor-map documentation / 屋内地図仕様):
- Geospatial Japan CKAN dataset page: https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2
- MLIT「高精度測位社会プロジェクト」indoor map data model (2018/2019 edition category codes)

Unresolved codes render **neutral** with **no on-screen label**.

## Space (B*)

| Code | Group | EN | JA | Label? |
|---|---|---|---|---|
| B001 | shop | Shop | 店舗 | no (generic area tint only) |
| B004 | amenity | Wheelchair waiting | 車イス待合室 | yes (when name present) |
| B005 | tickets | Tickets | 切符 | generic |
| B006 | info | Information | 案内 | generic |
| B007 | toilet | Men’s toilet | 男子トイレ | yes |
| B008 | toilet | Women’s toilet | 女子トイレ | yes |
| B014 | toilet | Accessible toilet | 多機能トイレ | yes |
| B016 | amenity | Nursing room | 授乳室 | generic |
| B019 | room | Other room | その他 | no |
| B021 | vertical | Stairs | 階段 | generic |
| B022 | vertical | Elevator | エレベーター | generic |
| B023 | vertical | Escalator | エスカレーター | generic |
| B025 | vertical | Slope | スロープ | generic |
| B029 | walkway | Walkway | 通路 | no |

## Facility (F*)

| Code | Group | EN | JA | Label? |
|---|---|---|---|---|
| F001 | toilet | Toilet | トイレ | generic |
| F002 | toilet | Toilet | トイレ | generic |
| F008 | toilet | Accessible toilet | 多機能トイレ | generic |
| F011 | vertical | Stairs | 階段 | generic |
| F012 | vertical | Elevator | エレベーター | generic |
| F013 | vertical | Escalator | エスカレーター | generic |
| F014 | vertical | Slope | スロープ | generic |
| F017 | exit | Exit / gate | 出口 | yes when name present |

## Network route_type (hypothesis verified in build)

| Code | Meaning | Sanity |
|---|---|---|
| 1 | Normal path | majority of links |
| 4 | Elevator | often 0 m horizontal |
| 5 | Escalator | many change level |
| 6 | Stairs | many change level |
| 7 | Slope / moving walkway | few |
