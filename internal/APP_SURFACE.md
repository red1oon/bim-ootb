# APP surface — generated index

> **Generated. Do not hand-edit.** `node scripts/gen_app_surface.js`
> Spec: `scripts/gen_app_surface.js` §W-APP-SURFACE. See CodeScrapBook §2 and §14.

The viewer god object is **written as `A.x`** (every module is `setupX(A)`) and
**read as `APP.x`**. Same object, two spellings — so `grep 'APP.camera ='` finds
nothing. This index is the missing "go to definition".

| | |
|---|---:|
| files scanned | 4271 |
| distinct fields | 2161 |
| written only as `A.x`/`app.x` (invisible to an `APP.` grep) | 1818 |
| read but never written (phantom) | 225 |
| — of those, read from production code | 136 |
| — of those, with an untied write: NOT proven dead (R11) | 23 |

## Phantom fields — read, never written

Each is a guard that can never be true, or a writer that was removed. Check before use.

| field | first read site | prod? |
|---|---|---|
| `APP.ActiveCell` | `erp/sheet_addin/wps_host.js:63` | **yes** |
| `APP.ActiveSheet` | `erp/sheet_addin/wps_host.js:54` | **yes** |
| `APP.ActiveWorkbook` | `erp/sheet_addin/wps_host.js:16` | **yes** |
| `APP.Ctx` | `erp/crud_overlay.js:500` | **yes** |
| `APP.Env` | `erp/crud_overlay.js:505` | **yes** |
| `APP.KernelOps` | `viewer/cpe_ledger_ticker.js:62` | **yes** |
| `APP.L` | `viewer/tests/witness_colour_truth_gpu.js:153` | no |
| `APP.LABOR_RATES` | `viewer/cpe_resource_panel.js:43` | **yes** |
| `APP.LIB_URL` | `tests/specs/10-deploy-integrity.spec.js:78` | no |
| `APP.Msg` | `erp/crud_overlay.js:2973` | **yes** |
| `APP.NF` | `viewer/tests/measure_whole_shed_push.js:47` | no |
| `APP.RUNTIME` | `erp/crud_overlay.js:448` | **yes** |
| `APP.UserName` | `erp/sheet_addin/wps_host.js:60` | **yes** |
| `APP.__cease3DProbe` | `viewer/tests/witness_drawn_film_frame.js:109` | no |
| `APP._allRoomVolumes` | `scripts/probe_buildpass_v2.js:80` | no |
| `APP._applyViewFilter` | `viewer/panels.js:2881` | **yes** |
| `APP._askTalk` | `viewer/tests/probe_find_talk.js:55` | no |
| `APP._bcfAuthor` | `viewer/bcf_export.js:104` | **yes** |
| `APP._billboardImage` | `viewer/fx_props_staffage.js:1830` | **yes** |
| `APP._cinemaOrbitActive` | `viewer/dlod_nav.js:400` | **yes** |
| `APP._concrete` | `viewer/streaming.js:1855` | **yes** |
| `APP._concreteTileM` | `viewer/streaming.js:1856` | **yes** |
| `APP._cpeViewfinderRender` | `viewer/main.js:833` | **yes** |
| `APP._csmNearFix` | `viewer/fx_sun_shadow.js:1005` | **yes** |
| `APP._egressRulesCache` | `viewer/rule_checklist.js:910` | **yes** |
| `APP._egressRulesSource` | `viewer/rule_checklist.js:910` | **yes** |
| `APP._envCache` | `tests/specs/20-s250-polish.spec.js:294` | no |
| `APP._fieldTrace` | `viewer/light_zones.js:1098` | **yes** |
| `APP._filmBounceOff` | `viewer/gi_still.js:1405` | **yes** |
| `APP._filmExpOff` | `viewer/fx_photo_staging.js:654` | **yes** |
| `APP._filmInheritOff` | `viewer/fx_photo_staging.js:613` | **yes** |
| `APP._filmParityOff` | `viewer/fx_photo_staging.js:62` | **yes** |
| `APP._glowSpriteCount` | `scripts/probe_glow_night.js:37` | no |
| `APP._gradePass` | `witness/witness_photo_grade.js:58` | no |
| `APP._gridGroup` | `tests/specs/20-s250-polish.spec.js:250` | no |
| `APP._hbaClassFilter` | `viewer/hba_lens.js:472` | **yes** |
| `APP._hbaPeriod` | `viewer/hba_avatars.js:63` | **yes** |
| `APP._hereTalk` | `viewer/whats_here.js:110` | **yes** |
| `APP._lpContext` | `viewer/lp_apply_restore.js:259` | **yes** |
| `APP._lpTwins` | `viewer/lp_build.js:467` | **yes** |
| `APP._mainPillActions` | `hr_bim_asset/tests/live/action_regression.js:19` | no |
| `APP._mepProxyOff` | `viewer/streaming.js:929` | **yes** |
| `APP._nightFixtureList` | `viewer/tests/witness_civil_fresh_import_fly.js:82` | no |
| `APP._photoDuskMood` | `viewer/fx_photo_staging.js:176` | **yes** |
| `APP._photoFacadeLightsDbg` | `scripts/probe_facade_warm_cool.js:56` | no |
| `APP._pickAnchor` | `viewer/tests/probe_pick_talk_mission.js:75` | no |
| `APP._pickCue` | `viewer/hud_cue.js:153` | **yes** |
| `APP._pickOnScan` | `viewer/main.js:1552` | **yes** |
| `APP._pickOnStep` | `viewer/main.js:1552` | **yes** |
| `APP._placeholderOff` | `viewer/streaming.js:1594` | **yes** |
| `APP._probeAimDepth` | `witness/witness_cpe_aim_retire.js:355` | no |
| `APP._rangeDb` | `viewer/clash_narrow.js:380` | **yes** |
| `APP._resetAllVisibility` | `viewer/panels.js:2880` | **yes** |
| `APP._shellTrace` | `viewer/light_zones.js:1121` | **yes** |
| `APP._stillAlbedoCap` | `viewer/fx_photo_staging.js:392` | **yes** |
| `APP._stillAo` | `viewer/gi_still.js:534` | **yes** |
| `APP._stillAoLamps` | `viewer/fx_still_refine.js:498` | **yes** |
| `APP._stillCalib` | `viewer/fx_photo_staging.js:254` | **yes** |
| `APP._stillCapCentre` | `viewer/light_zones.js:337` | **yes** |
| `APP._stillContact` | `viewer/sourced_light.js:353` | **yes** |
| `APP._stillExpMul` | `viewer/fx_photo_staging.js:416` | **yes** |
| `APP._stillFixNonLum` | `viewer/tools.js:1596` | **yes** |
| `APP._stillFloorContact` | `viewer/sourced_light.js:339` | **yes** |
| `APP._stillFloorFSmooth` | `viewer/sourced_light.js:1424` | **yes** |
| `APP._stillGiAlb` | `viewer/gi_still.js:866` | **yes** |
| `APP._stillGiBound` | `viewer/gi_still.js:858` | **yes** |
| `APP._stillGiRedist` | `viewer/gi_still.js:862` | **yes** |
| `APP._stillGlassBlock` | `viewer/light_zones.js:959` | **yes** |
| `APP._stillGlassEnv` | `viewer/glass_fresnel.js:123` | **yes** |
| `APP._stillGlassTone` | `viewer/sourced_light.js:929` | **yes** |
| `APP._stillGroundLaw` | `viewer/fx_photo_staging.js:15` | **yes** |
| `APP._stillGroundMode` | `viewer/light_zones.js:860` | **yes** |
| `APP._stillIr` | `viewer/sourced_light.js:657` | **yes** |
| `APP._stillIrColour` | `viewer/sourced_light.js:661` | **yes** |
| `APP._stillIrc` | `viewer/light_zones.js:148` | **yes** |
| `APP._stillLampCapNearest` | `viewer/tools.js:2673` | **yes** |
| `APP._stillLampData` | `viewer/sourced_light.js:557` | **yes** |
| `APP._stillLampEn` | `viewer/sourced_light.js:786` | **yes** |
| `APP._stillLampShadow` | `viewer/tools.js:2537` | **yes** |
| `APP._stillLocalExp` | `viewer/gi_still.js:1036` | **yes** |
| `APP._stillMeterMode` | `viewer/fx_photo_staging.js:665` | **yes** |
| `APP._stillObjContact` | `viewer/sourced_light.js:327` | **yes** |
| `APP._stillPortalSort` | `viewer/sky_portal.js:154` | **yes** |
| `APP._stillPortalsKeep` | `viewer/sky_portal.js:107` | **yes** |
| `APP._stillShadowCascade` | `viewer/fx_sun_shadow.js:792` | **yes** |
| `APP._stillShadowEdge` | `viewer/fx_sun_shadow.js:749` | **yes** |
| `APP._stillShellCull` | `viewer/light_zones.js:1134` | **yes** |
| `APP._stillShellReach` | `viewer/light_zones.js:852` | **yes** |
| `APP._stillSkyExactAllN` | `viewer/light_zones.js:790` | **yes** |
| `APP._stillSkyExactAllShell` | `viewer/light_zones.js:813` | **yes** |
| `APP._stillSkyExactCov` | `viewer/light_zones.js:812` | **yes** |
| `APP._stillSkyOpenRoof` | `viewer/light_zones.js:805` | **yes** |
| `APP._stillSrgbFix` | `viewer/fx_photo_staging.js:390` | **yes** |
| `APP._stillTorch` | `viewer/fx_photo_staging.js:698` | **yes** |
| `APP._streaming` | `tests/specs/s271-mobile-perf.spec.js:84` | no |
| `APP._structuralRulesCache` | `viewer/rule_checklist.js:833` | **yes** |
| `APP._structuralRulesSource` | `viewer/rule_checklist.js:833` | **yes** |
| `APP._sunCycleActive` | `viewer/tools.js:1183` | **yes** |
| `APP._swCacheVersion` | `viewer/rule_checklist.js:381` | **yes** |
| `APP._teardownStillRefine` | `scripts/probe_ground_albedo.js:85` | no |
| `APP._tmState` | `tests/whitebox_regression.js:964` | no |
| `APP._updateFacadeFacing` | `scripts/probe_facade_warm_cool.js:88` | no |
| `APP._useRangeStream` | `viewer/clash_narrow.js:403` | **yes** |
| `APP._walkMode` | `viewer/panels.js:1681` | **yes** |
| `APP._walkThereArrived` | `viewer/hud_cue.js:157` | **yes** |
| `APP._walkThereStep` | `viewer/hud_cue.js:156` | **yes** |
| `APP.a` | `modeller/dxf2analytical.js:25` | **yes** |
| `APP.added` | `pdf/pdf_write.js:550` | **yes** |
| `APP.applicable` | `viewer/tests/witness_speed_zones.js:379` | no |
| `APP.area` | `modeller/load_summary.js:88` | **yes** |
| `APP.askAnswers` | `viewer/tests/witness_find_ask_answers.js:186` | no |
| `APP.askBuildWorkbook` | `viewer/tests/witness_find_ask_answers.js:203` | no |
| `APP.askInput` | `viewer/nf_panel_search.js:18` | **yes** |
| `APP.askIsActive` | `scripts/film_talk_shorts/take_a.js:37` | **yes** |
| `APP.askRun` | `viewer/tests/witness_find_ask_answers.js:128` | **yes** |
| `APP.askSuggest` | `viewer/tests/witness_find_ask_answers.js:105` | no |
| `APP.ax` | `modeller/tests/witness_edit_tools.js:92` | no |
| `APP.b` | `modeller/dxf2analytical.js:25` | **yes** |
| `APP.bind` | `erp/crud_overlay.js:443` | **yes** |
| `APP.budget` | `capex/tests/witness_td_pack_dash.js:124` | no |
| `APP.buildingName` | `viewer/hba_iot.js:268` | **yes** |
| `APP.bytes` | `erp/tests/witness_bimdoc_live.js:312` | no |
| `APP.clientName` | `erp/overlay/pills.js:27` | **yes** |
| `APP.closeSunglass` | `viewer/main.js:372` | **yes** |
| `APP.column` | `viewer/tests/witness_speed_zones.js:380` | no |
| `APP.contributeBuilding` | `tests/specs/20-s250-polish.spec.js:338` | no |
| `APP.convertSql` | `erp/crud_overlay.js:1842` | **yes** |
| `APP.counts` | `viewer/tests/witness_speed_zones.js:378` | no |
| `APP.ctx` | `viewer/tests/probe_nl_layers.js:70` | no |
| `APP.currentBuilding` | `viewer/cpe_room_title.js:296` | **yes** |
| `APP.error` | `viewer/tests/witness_colour_truth_gpu.js:151` | no |
| `APP.errs` | `capex/tests/witness_td_pack_dash.js:142` | no |
| `APP.fault` | `viewer/tests/witness_light_field_db.js:98` | no |
| `APP.faultGi` | `viewer/tests/witness_light_field_db.js:103` | no |
| `APP.fieldSweepMs` | `viewer/tests/witness_light_field_db.js:96` | no |
| `APP.forEach` | `capex/tests/witness_uat_chain.js:149` | no |
| `APP.freezePerfBuild` | `viewer/maxq_start.js:923` | **yes** |
| `APP.freezePerfCompositeOntoCanvas` | `viewer/lp_hud.js:829` | **yes** |
| `APP.gate` | `viewer/tests/probe_sim_readers.js:103` | no |
| `APP.giBlown` | `viewer/tests/witness_light_field_db.js:104` | no |
| `APP.glassMs` | `viewer/tests/witness_light_field_db.js:96` | no |
| `APP.glassReflDark` | `viewer/tests/witness_light_field_db.js:98` | no |
| `APP.hear` | `viewer/tests/probe_nl_layers.js:50` | no |
| `APP.here` | `viewer/tests/probe_sim_readers.js:104` | no |
| `APP.host` | `erp/overlay/door_drop.js:218` | **yes** |
| `APP.id` | `modeller/tests/witness_edit_tools.js:91` | no |
| `APP.inl` | `viewer/tests/probe_sim_readers.js:104` | no |
| `APP.integrity` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.kernelOps` | `viewer/tm_lifecycle_api.js:736` | **yes** |
| `APP.key` | `pdf/pictures.js:266` | **yes** |
| `APP.length` | `modeller/lod/gusset_pack.js:31` | **yes** |
| `APP.line` | `viewer/tests/probe_sim_readers.js:104` | no |
| `APP.listening` | `viewer/tests/probe_sim_readers.js:103` | no |
| `APP.load` | `erp/overlay/door_drop.js:217` | **yes** |
| `APP.logs` | `viewer/tests/probe_nl_layers.js:69` | no |
| `APP.lookup` | `erp/tests/witness_bimdoc_live.js:309` | no |
| `APP.lvl` | `erp/ninja_stage.js:262` | **yes** |
| `APP.map` | `modeller/lod/joint_pack.js:433` | **yes** |
| `APP.master` | `erp/ninja_stage.js:263` | **yes** |
| `APP.materializeZones` | `optics_hud.js:34` | **yes** |
| `APP.mem` | `viewer/tests/probe_sim_readers.js:109` | no |
| `APP.menuTo` | `viewer/tests/probe_nl_layers.js:50` | no |
| `APP.n` | `modeller/dxf2analytical.js:28` | **yes** |
| `APP.obj` | `pdf/pictures.js:266` | **yes** |
| `APP.onSectionOff` | `viewer/tools.js:526` | **yes** |
| `APP.onSectionSliderChange` | `viewer/tools.js:600` | **yes** |
| `APP.openTab` | `erp/crud_overlay.js:507` | **yes** |
| `APP.order` | `erp/tests/gen_idempiere_identity.js:58` | no |
| `APP.page` | `viewer/tests/probe_nl_layers.js:50` | no |
| `APP.pageErrors` | `viewer/tests/witness_colour_truth_gpu.js:151` | no |
| `APP.paramsToParas` | `erp/idempiere.html:5369` | **yes** |
| `APP.parasToParams` | `erp/idempiere.html:5388` | **yes** |
| `APP.patch` | `viewer/tests/probe_sim_readers.js:103` | no |
| `APP.pg` | `pdf/pdf_write.js:544` | **yes** |
| `APP.pinstanceList` | `erp/idempiere.html:5353` | **yes** |
| `APP.poses` | `viewer/tests/witness_colour_truth_gpu.js:141` | no |
| `APP.probeGradeHdr` | `scripts/probe_grade_hdr.js:20` | no |
| `APP.probes` | `capex/tests/witness_td_pack_dash.js:142` | no |
| `APP.ready` | `viewer/tests/probe_sim_readers.js:103` | no |
| `APP.requestRender` | `capex/tests/witness_uat_chain.js:114` | no |
| `APP.resident` | `viewer/tests/witness_light_field_db.js:106` | no |
| `APP.role` | `erp/tests/witness_doctor_access_page.js:31` | no |
| `APP.rowBytes` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.rowFileDelta` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.rowRaw` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.rows` | `viewer/tests/witness_speed_zones.js:379` | no |
| `APP.said` | `viewer/tests/probe_nl_layers.js:50` | no |
| `APP.saveLines` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.saveMs` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.saveWallMs` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.savedBytes` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.sched` | `capex/tests/witness_td_pack_dash.js:137` | no |
| `APP.sessionContext` | `erp/crud_overlay.js:468` | **yes** |
| `APP.shellPassMs` | `viewer/tests/witness_light_field_db.js:96` | no |
| `APP.showInfoPanel` | `viewer/navigate_engine.js:332` | **yes** |
| `APP.sim` | `viewer/tests/probe_sim_readers.js:104` | no |
| `APP.siteProgressCompute` | `viewer/tests/witness_request_one_home.js:128` | no |
| `APP.sky` | `viewer/fx_cpe_reveal_bands.js:1018` | **yes** |
| `APP.slice` | `modeller/lod/joint_pack.js:434` | **yes** |
| `APP.sourcedStage` | `viewer/tests/witness_light_field_db.js:96` | no |
| `APP.src` | `capex/tests/witness_td_pack_dash.js:122` | no |
| `APP.srcBytes` | `viewer/tests/witness_light_field_db.js:94` | no |
| `APP.stagingTotal` | `viewer/tests/witness_light_field_db.js:96` | no |
| `APP.start` | `viewer/tests/probe_sim_readers.js:103` | no |
| `APP.startFlyTour` | `viewer/main.js:1327` | **yes** |
| `APP.startMaxQ` | `scripts/probe_bake_start.js:22` | no |
| `APP.std` | `viewer/tests/witness_colour_truth_gpu.js:176` | no |
| `APP.sw` | `viewer/tests/witness_colour_truth_gpu.js:151` | no |
| `APP.t` | `modeller/dxf2analytical.js:25` | **yes** |
| `APP.talkAskYesNo` | `viewer/walk.js:48` | **yes** |
| `APP.talkClearYesNo` | `viewer/walk.js:40` | **yes** |
| `APP.talkSay` | `viewer/go_there.js:674` | **yes** |
| `APP.toUpperCase` | `viewer/tests/witness_rvt_progress_bar.js:77` | no |
| `APP.toast` | `viewer/dlod_nav.js:2004` | **yes** |
| `APP.v` | `viewer/tests/witness_colour_truth_gpu.js:151` | no |
| `APP.vacuous` | `viewer/tests/witness_speed_zones.js:370` | no |
| `APP.viewer` | `scripts/probe_drag_scale.js:39` | no |
| `APP.waitSaid` | `viewer/tests/probe_nl_layers.js:50` | no |
| `APP.walkSpeed` | `tests/specs/03-walk-sitecam-cycle.spec.js:227` | no |
| `APP.win` | `erp/ninja_stage.js:260` | **yes** |
| `APP.x0` | `viewer/chainage_grid.js:39` | **yes** |
| `APP.x1` | `viewer/chainage_grid.js:39` | **yes** |
| `APP.xml` | `xls/xlsx_features.js:21` | **yes** |
| `APP.y0` | `viewer/chainage_grid.js:39` | **yes** |
| `APP.y1` | `viewer/chainage_grid.js:39` | **yes** |

## Phantom, but an untied write exists

The index found no writer it can tie to the shared object, yet production code assigns a field of this name through a
local `A.`/`app.` it could not tie. Probably NOT dead: read that line before trusting "phantom".

| field | untied write site |
|---|---|
| `APP._askTalk` | `viewer/find_ask.js:549` *(as `A.`)* |
| `APP._hereTalk` | `viewer/find_talk.js:860` *(as `A.`)* |
| `APP._pickAnchor` | `viewer/find_talk.js:800` *(as `A.`)* |
| `APP._pickCue` | `viewer/find_talk.js:805` *(as `A.`)* |
| `APP._pickOnScan` | `viewer/find_talk.js:865` *(as `A.`)* |
| `APP._pickOnStep` | `viewer/find_talk.js:863` *(as `A.`)* |
| `APP._sunCycleActive` | `viewer/tm_panel.js:453` *(as `app.`)* |
| `APP._walkThereArrived` | `viewer/find_talk.js:862` *(as `A.`)* |
| `APP._walkThereStep` | `viewer/find_talk.js:858` *(as `A.`)* |
| `APP.askAnswers` | `viewer/find_ask.js:459` *(as `A.`)* |
| `APP.askBuildWorkbook` | `viewer/find_ask.js:461` *(as `A.`)* |
| `APP.askInput` | `viewer/find_ask.js:539` *(as `A.`)* |
| `APP.askIsActive` | `viewer/find_ask.js:538` *(as `A.`)* |
| `APP.askRun` | `viewer/find_ask.js:461` *(as `A.`)* |
| `APP.askSuggest` | `viewer/find_ask.js:461` *(as `A.`)* |
| `APP.freezePerfBuild` | `viewer/cpe_freeze_perf.js:71` *(as `A.`)* |
| `APP.freezePerfCompositeOntoCanvas` | `viewer/cpe_freeze_perf.js:136` *(as `A.`)* |
| `APP.onSectionOff` | `viewer/grid_scissors.js:525` *(as `A.`)* |
| `APP.onSectionSliderChange` | `viewer/grid_scissors.js:524` *(as `A.`)* |
| `APP.start` | `viewer/schedule_author.js:3169` *(as `A.`)* |
| `APP.talkAskYesNo` | `viewer/find_talk.js:854` *(as `A.`)* |
| `APP.talkClearYesNo` | `viewer/find_talk.js:855` *(as `A.`)* |
| `APP.talkSay` | `viewer/find_talk.js:868` *(as `A.`)* |

## All fields

| field | written at | writes | reads |
|---|---|---:|---:|
| `APP.ActiveCell` | — *phantom* | 0 | 1 |
| `APP.ActiveSheet` | — *phantom* | 0 | 2 |
| `APP.ActiveWorkbook` | — *phantom* | 0 | 2 |
| `APP.BARE_METAL_PBR` | `viewer/streaming.js:786` *(as `A.`)* | 1 | 4 |
| `APP.BLANK_MODE` | `viewer/config.js:42` *(as `A.`)* | 1 | 4 |
| `APP.BLD_BASE` | `viewer/config.js:50` *(as `A.`)* | 1 | 4 |
| `APP.CACHE_DB_NAME` | `viewer/scene.js:539` *(as `A.`)* | 1 | 4 |
| `APP.CACHE_STORE` | `viewer/scene.js:540` *(as `A.`)* | 1 | 50 |
| `APP.CITY_URL` | `viewer/config.js:49` *(as `A.`)* | 1 | 20 |
| `APP.CIVIL_EARTHWORK_OPACITY` | `viewer/streaming.js:1657` *(as `A.`)* | 1 | 2 |
| `APP.CONTRIBUTE_PAR` | `viewer/config.js:113` *(as `A.`)* | 1 | 5 |
| `APP.Ctx` | — *phantom* | 0 | 1 |
| `APP.DB_URL` | `erp/kanban_lens.html:245` | 2 | 83 |
| `APP.DEFAULT_COLOR` | `viewer/config.js:73` *(as `A.`)* | 1 | 8 |
| `APP.DISC_COLORS` | `viewer/config.js:67` *(as `A.`)* | 1 | 36 |
| `APP.EMBEDDED` | `viewer/config.js:53` *(as `A.`)* | 1 | 3 |
| `APP.EXPORTER_PLACEHOLDER_MAT_NAMES` | `viewer/streaming.js:751` *(as `A.`)* | 1 | 2 |
| `APP.Env` | — *phantom* | 0 | 1 |
| `APP.FIND_GUID` | `viewer/config.js:59` *(as `A.`)* | 1 | 9 |
| `APP.FLYTHRU_BOX_EDGES` | `viewer/cpe_flythru_dims.js:541` *(as `A.`)* | 1 | 1 |
| `APP.FLYTHRU_DRAW_CONTRACT` | `viewer/cpe_flythru_dims.js:386` *(as `A.`)* | 1 | 1 |
| `APP.HOME_URL` | `viewer/config.js:55` *(as `A.`)* | 1 | 4 |
| `APP.KernelOps` | — *phantom* | 0 | 1 |
| `APP.L` | — *phantom* | 0 | 2 |
| `APP.LABOR_PROD` | `viewer/config.js:92` *(as `A.`)* | 1 | 1 |
| `APP.LABOR_RATES` | — *phantom* | 0 | 1 |
| `APP.LEGACY_ERP` | `viewer/config.js:63` *(as `A.`)* | 2 | 2 |
| `APP.LEGACY_ERP_CTX` | `viewer/config.js:64` *(as `A.`)* | 2 | 2 |
| `APP.LIB_URL` | — *phantom* | 0 | 1 |
| `APP.MATERIAL_COSTS` | `viewer/config.js:76` *(as `A.`)* | 1 | 4 |
| `APP.MEP_HUE_ACHROMATIC_MAX` | `viewer/streaming.js:733` *(as `A.`)* | 1 | 9 |
| `APP.METAL_PBR_CLASSES` | `viewer/streaming.js:784` *(as `A.`)* | 1 | 4 |
| `APP.Msg` | — *phantom* | 0 | 4 |
| `APP.NF` | — *phantom* | 0 | 7 |
| `APP.NIGHT_LIGHT_INTENSITY_BASE` | `viewer/tools.js:1703` *(as `A.`)* | 1 | 5 |
| `APP.PAN_SPEED` | `viewer/config.js:107` *(as `A.`)* | 1 | 2 |
| `APP.PHASE_MAP` | `viewer/config.js:98` *(as `A.`)* | 1 | 4 |
| `APP.PORCELAIN_PBR` | `viewer/streaming.js:768` *(as `A.`)* | 1 | 6 |
| `APP.PROD_BASE` | `viewer/config.js:40` *(as `A.`)* | 1 | 12 |
| `APP.PROXY_NAME_MAT` | `viewer/streaming.js:803` *(as `A.`)* | 1 | 2 |
| `APP.RECORD_ID` | `viewer/config.js:54` *(as `A.`)* | 1 | 1 |
| `APP.RUNTIME` | — *phantom* | 0 | 4 |
| `APP.STREAM_FLUSH_EVERY` | `viewer/streaming.js:2881` *(as `A.`)* | 1 | 4 |
| `APP.STREAM_STEP` | `viewer/streaming.js:2882` *(as `A.`)* | 1 | 3 |
| `APP.THREE_Matrix4` | `viewer/tests/witness_batch_append.js:96` | 1 | 2 |
| `APP.UserName` | — *phantom* | 0 | 1 |
| `APP.WALK_EYE_HEIGHT` | `viewer/config.js:105` *(as `A.`)* | 1 | 26 |
| `APP.WALK_SPEED` | `viewer/config.js:106` *(as `A.`)* | 1 | 5 |
| `APP.WALK_STEP_COOLDOWN_MS` | `viewer/config.js:110` *(as `A.`)* | 1 | 2 |
| `APP.WALK_STEP_DISTANCE` | `viewer/config.js:109` *(as `A.`)* | 7 | 16 |
| `APP.WALK_STEP_THRESHOLD` | `viewer/config.js:108` *(as `A.`)* | 1 | 3 |
| `APP._CACHE_MAX_BLOB_BYTES` | `viewer/scene.js:1577` *(as `A.`)* | 2 | 8 |
| `APP._CACHE_WRITE_TIMEOUT_MS` | `viewer/scene.js:1992` *(as `A.`)* | 1 | 5 |
| `APP._CLASH_PAGE_SIZE` | `viewer/clash_report.js:107` *(as `A.`)* | 12 | 23 |
| `APP._MAX_CACHE_ENTRIES` | `viewer/scene.js:650` *(as `A.`)* | 1 | 3 |
| `APP._MERGE_GEO_TABLES` | `viewer/scene.js:1145` *(as `A.`)* | 1 | 7 |
| `APP._MERGE_GUID_ROW_TABLES` | `viewer/scene.js:1148` *(as `A.`)* | 1 | 3 |
| `APP._MERGE_META_TABLES` | `viewer/scene.js:1142` *(as `A.`)* | 1 | 5 |
| `APP._SQL` | `viewer/streaming.js:4171` *(as `A.`)* | 1 | 62 |
| `APP._TRIPLANAR_BY_NAME` | `viewer/streaming.js:1949` *(as `A.`)* | 1 | 5 |
| `APP._TRIPLANAR_MAT` | `viewer/streaming.js:1948` *(as `A.`)* | 1 | 5 |
| `APP._TRI_BIG_CLASSES` | `viewer/streaming.js:971` *(as `A.`)* | 1 | 3 |
| `APP.__cease3DProbe` | — *phantom* | 0 | 2 |
| `APP.__ceaseSubjectOff` | `viewer/tests/witness_drawn_film_frame.js:114` *(as `A.`)* | 2 | 2 |
| `APP.__cpeAimOff` | `witness/witness_cpe_corr_brush.js:190` *(as `A.`)* | 2 | 2 |
| `APP.__frameQaCv` | `viewer/maxq_capture_stitch.js:625` *(as `A.`)* | 1 | 2 |
| `APP.__tmIsolateOff` | `viewer/tests/witness_drawn_film_frame.js:85` | 4 | 4 |
| `APP._allRoomVolumes` | — *phantom* | 0 | 2 |
| `APP._alphaOf` | `viewer/streaming.js:957` *(as `A.`)* | 1 | 9 |
| `APP._ambienceTick` | `viewer/tools.js:798` *(as `A.`)* | 1 | 5 |
| `APP._aoExcludeWrap` | `viewer/fx_composer.js:81` *(as `A.`)* | 1 | 3 |
| `APP._applyDiscVisibility` | `viewer/panels.js:1137` *(as `A.`)* | 1 | 15 |
| `APP._applyGroundTexture` | `viewer/tools.js:294` *(as `A.`)* | 1 | 7 |
| `APP._applyNightGlowToMatCache` | `viewer/tools.js:1732` *(as `A.`)* | 1 | 4 |
| `APP._applyPendingPatch` | `viewer/scene.js:2231` *(as `A.`)* | 1 | 6 |
| `APP._applyViewFilter` | — *phantom* | 0 | 4 |
| `APP._archGroundZ` | `viewer/city.js:274` *(as `A.`)* | 1 | 3 |
| `APP._areaBackups` | `viewer/measure.js:1166` *(as `A.`)* | 2 | 5 |
| `APP._areaCache` | `viewer/measure.js:1384` *(as `A.`)* | 1 | 4 |
| `APP._askTalk` | — *phantom* | 0 | 2 |
| `APP._bakeCameraPoseAt` | `viewer/maxq_start.js:432` *(as `A.`)* | 1 | 7 |
| `APP._bakeOwned` | `viewer/scene.js:549` *(as `A.`)* | 1 | 8 |
| `APP._bareMetalKey` | `viewer/streaming.js:789` *(as `A.`)* | 1 | 2 |
| `APP._batchAppendOn` | `viewer/streaming.js:2913` *(as `A.`)* | 1 | 3 |
| `APP._batchAppendQ` | `viewer/streaming.js:2914` *(as `A.`)* | 1 | 3 |
| `APP._batchAppendSlots` | `viewer/streaming.js:2897` *(as `A.`)* | 2 | 4 |
| `APP._batchAppends` | `viewer/streaming.js:2897` *(as `A.`)* | 2 | 4 |
| `APP._batchDiscMap` | `viewer/streaming.js:2963` *(as `A.`)* | 2 | 11 |
| `APP._batchFlushCount` | `viewer/streaming.js:3835` *(as `A.`)* | 1 | 4 |
| `APP._batchHashIx` | `viewer/streaming.js:3182` *(as `A.`)* | 2 | 3 |
| `APP._batchLayoutMatches` | `viewer/streaming.js:2918` *(as `A.`)* | 1 | 2 |
| `APP._batchMeta` | `viewer/streaming.js:2957` *(as `A.`)* | 2 | 208 |
| `APP._batchStoreyMap` | `viewer/streaming.js:2963` *(as `A.`)* | 2 | 11 |
| `APP._bboxCleared` | `viewer/streaming.js:451` *(as `A.`)* | 5 | 10 |
| `APP._bboxMaterial` | `viewer/helpers.js:535` *(as `A.`)* | 1 | 9 |
| `APP._bboxPlaceholder` | `viewer/streaming.js:544` *(as `A.`)* | 1 | 1 |
| `APP._bboxPlaceholders` | `viewer/streaming.js:548` *(as `A.`)* | 2 | 13 |
| `APP._bcf` | `viewer/bcf_export.js:156` *(as `A.`)* | 1 | 6 |
| `APP._bcfAuthor` | — *phantom* | 0 | 6 |
| `APP._bcfClip` | `viewer/bcf_import.js:94` *(as `A.`)* | 2 | 4 |
| `APP._bcfTintOn` | `viewer/bcf_import.js:108` *(as `A.`)* | 2 | 3 |
| `APP._bdEverDrawn` | `viewer/maxq_start.js:1450` *(as `A.`)* | 1 | 4 |
| `APP._bdSeenLast` | `viewer/maxq_start.js:1435` *(as `A.`)* | 1 | 4 |
| `APP._beamOffsetMats` | `viewer/streaming.js:2448` *(as `A.`)* | 1 | 3 |
| `APP._billboardAutoBuild` | `viewer/fx_props_staffage.js:1801` *(as `A.`)* | 1 | 3 |
| `APP._billboardFit` | `viewer/fx_props_staffage.js:1838` *(as `A.`)* | 1 | 3 |
| `APP._billboardImage` | — *phantom* | 0 | 4 |
| `APP._billboardNameState` | `viewer/fx_props_staffage.js:2008` *(as `A.`)* | 1 | 1 |
| `APP._bimGuidsForClass` | `viewer/main.js:50` | 1 | 2 |
| `APP._bimHighlight` | `viewer/main.js:57` | 1 | 5 |
| `APP._bimPostFocus` | `viewer/main.js:39` | 1 | 4 |
| `APP._blankHeld` | `viewer/maxq_start.js:2373` *(as `A.`)* | 1 | 3 |
| `APP._blobToThumbUrl` | `viewer/issues.js:67` *(as `A.`)* | 1 | 2 |
| `APP._bloomOff` | `viewer/fx_still_refine.js:959` *(as `A.`)* | 1 | 3 |
| `APP._bloomPass` | `viewer/fx_composer.js:196` *(as `A.`)* | 1 | 15 |
| `APP._bmByKey` | `viewer/streaming.js:2897` *(as `A.`)* | 2 | 6 |
| `APP._bmShapeWarned` | `viewer/streaming.js:195` *(as `A.`)* | 1 | 2 |
| `APP._bom` | `viewer/panels.js:1497` *(as `A.`)* | 2 | 19 |
| `APP._bomDb` | `viewer/panels.js:2978` *(as `A.`)* | 1 | 4 |
| `APP._boxShapeRollup` | `viewer/streaming.js:1566` *(as `A.`)* | 1 | 3 |
| `APP._boxShapes` | `viewer/streaming.js:1578` *(as `A.`)* | 1 | 3 |
| `APP._bsDrawErrLogged` | `viewer/maxq_capture_stitch.js:450` *(as `A.`)* | 1 | 2 |
| `APP._buildBillboardArt` | `viewer/fx_props_staffage.js:1806` *(as `A.`)* | 1 | 3 |
| `APP._buildBillboardNamePlate` | `viewer/fx_props_staffage.js:1927` *(as `A.`)* | 1 | 3 |
| `APP._buildClashDeepLink` | `viewer/measure.js:702` *(as `A.`)* | 1 | 9 |
| `APP._buildExportHtml` | `viewer/clash_report.js:98` *(as `A.`)* | 1 | 5 |
| `APP._buildGraphRoute` | `viewer/tour.js:471` *(as `A.`)* | 1 | 3 |
| `APP._buildGraphRouteInner` | `viewer/tour.js:482` *(as `A.`)* | 1 | 2 |
| `APP._buildPill` | `viewer/panels.js:2781` *(as `A.`)* | 1 | 7 |
| `APP._buildSunglassPanel` | `viewer/panels.js:616` *(as `A.`)* | 1 | 2 |
| `APP._buildTourInner` | `viewer/tour.js:956` *(as `A.`)* | 1 | 2 |
| `APP._buildingCol` | `viewer/scene.js:1242` *(as `A.`)* | 4 | 8 |
| `APP._burninDatumDir` | `viewer/maxq_start.js:50` *(as `A.`)* | 1 | 10 |
| `APP._burninFrameIdx` | `viewer/maxq_start.js:2144` | 1 | 2 |
| `APP._bvhPending` | `viewer/streaming.js:2633` *(as `A.`)* | 3 | 18 |
| `APP._bvhRunning` | `viewer/streaming.js:2635` *(as `A.`)* | 2 | 11 |
| `APP._cacheDisabled` | `viewer/scene.js:559` *(as `A.`)* | 4 | 9 |
| `APP._cacheEvictable` | `viewer/scene.js:657` *(as `A.`)* | 1 | 2 |
| `APP._cacheHitLogged` | `viewer/scene.js:1883` *(as `A.`)* | 1 | 4 |
| `APP._cacheIssuesForExport` | `viewer/excel.js:9` *(as `A.`)* | 1 | 5 |
| `APP._cachedIssues` | `viewer/excel.js:7` *(as `A.`)* | 3 | 4 |
| `APP._cachedOk` | `viewer/scene.js:780` *(as `A.`)* | 3 | 8 |
| `APP._cachedPairCounts` | `viewer/clash_report.js:10` *(as `A.`)* | 3 | 8 |
| `APP._calcGroundY` | `viewer/tools.js:8` *(as `A.`)* | 1 | 12 |
| `APP._camBimSnapshot` | `viewer/sitecam.js:33` *(as `A.`)* | 2 | 4 |
| `APP._camFlyId` | `viewer/go_there.js:498` *(as `A.`)* | 3 | 7 |
| `APP._camGpsPos` | `viewer/clash_snag.js:19` *(as `A.`)* | 5 | 32 |
| `APP._camHeading` | `viewer/sitecam.js:34` *(as `A.`)* | 3 | 15 |
| `APP._camLight` | `viewer/fx_photo_staging.js:491` *(as `A.`)* | 1 | 26 |
| `APP._camOrientHandler` | `viewer/sitecam.js:35` *(as `A.`)* | 4 | 10 |
| `APP._camPhotoBlob` | `viewer/clash_snag.js:104` *(as `A.`)* | 4 | 4 |
| `APP._camStream` | `viewer/sitecam.js:29` *(as `A.`)* | 3 | 6 |
| `APP._camTake` | `viewer/sitecam.js:180` *(as `A.`)* | 4 | 8 |
| `APP._camTakeDone` | `viewer/sitecam.js:474` *(as `A.`)* | 1 | 2 |
| `APP._camTakeUi` | `viewer/sitecam.js:462` *(as `A.`)* | 1 | 4 |
| `APP._camTimerIv` | `viewer/sitecam.js:32` *(as `A.`)* | 3 | 5 |
| `APP._camTorch` | `viewer/fx_photo_staging.js:701` *(as `A.`)* | 1 | 30 |
| `APP._canvasCoords` | `viewer/sitecam.js:392` *(as `A.`)* | 1 | 3 |
| `APP._canvasPointerDown` | `viewer/panels.js:541` *(as `A.`)* | 5 | 6 |
| `APP._capMarks` | `viewer/maxq_capture_stitch.js:30` | 2 | 5 |
| `APP._capT0` | `viewer/maxq_capture_stitch.js:36` | 1 | 4 |
| `APP._captureCtx` | `viewer/maxq_capture_stitch.js:50` *(as `A.`)* | 1 | 1 |
| `APP._catFirst` | `scripts/probe_dim_catalogue.js:206` *(as `A.`)* | 1 | 2 |
| `APP._cease3DKeptSeen` | `viewer/tests/witness_drawn_film_frame.js:113` *(as `A.`)* | 1 | 1 |
| `APP._cease3DSeen` | `viewer/tests/witness_drawn_film_frame.js:113` *(as `A.`)* | 1 | 1 |
| `APP._chainageDropGuid` | `viewer/tests/witness_chainage_grid.js:95` *(as `A.`)* | 2 | 5 |
| `APP._checkCache` | `viewer/scene.js:766` *(as `A.`)* | 1 | 6 |
| `APP._chromaOf` | `viewer/streaming.js:737` *(as `A.`)* | 1 | 10 |
| `APP._cinemaFanMeshesDebug` | `viewer/fx_cpe_reveal_bands.js:1024` *(as `A.`)* | 1 | 5 |
| `APP._cinemaOrbitActive` | — *phantom* | 0 | 3 |
| `APP._cinemaPathEdit` | `viewer/fx_cinema_orbit.js:73` *(as `A.`)* | 24 | 64 |
| `APP._cityAutoLoad` | `viewer/city.js:580` *(as `A.`)* | 1 | 4 |
| `APP._cityBlastDominant` | `viewer/city.js:948` *(as `A.`)* | 1 | 2 |
| `APP._cityBlastDominantFrac` | `viewer/city.js:948` *(as `A.`)* | 1 | 2 |
| `APP._cityBlastNearest` | `viewer/city.js:947` *(as `A.`)* | 1 | 1 |
| `APP._cityBlastNearestDist` | `viewer/city.js:947` *(as `A.`)* | 1 | 1 |
| `APP._cityBlowFarARC` | `viewer/city.js:874` *(as `A.`)* | 1 | 2 |
| `APP._cityBuildingAABB` | `viewer/city.js:436` *(as `A.`)* | 1 | 5 |
| `APP._cityBuildingBytes` | `viewer/city.js:84` *(as `A.`)* | 2 | 9 |
| `APP._cityBuildingElems` | `viewer/city.js:88` *(as `A.`)* | 2 | 11 |
| `APP._cityCounted` | `viewer/city.js:556` *(as `A.`)* | 2 | 2 |
| `APP._cityDiscGate` | `viewer/city.js:581` *(as `A.`)* | 1 | 3 |
| `APP._cityDoneElements` | `viewer/city.js:556` *(as `A.`)* | 2 | 2 |
| `APP._cityElemBudget` | `viewer/city.js:87` *(as `A.`)* | 1 | 3 |
| `APP._cityEvictNonVisible` | `viewer/city.js:235` *(as `A.`)* | 1 | 2 |
| `APP._cityEvictToBudget` | `viewer/city.js:213` *(as `A.`)* | 1 | 2 |
| `APP._cityEvictVictims` | `viewer/city.js:145` *(as `A.`)* | 1 | 4 |
| `APP._cityFacadeTotal` | `viewer/city.js:557` *(as `A.`)* | 1 | 5 |
| `APP._cityFocus` | `viewer/city.js:597` *(as `A.`)* | 2 | 7 |
| `APP._cityFocusSneak` | `viewer/city.js:885` *(as `A.`)* | 1 | 3 |
| `APP._cityFollowHooked` | `viewer/city.js:587` *(as `A.`)* | 1 | 2 |
| `APP._cityGeoBytes` | `viewer/city.js:90` *(as `A.`)* | 1 | 2 |
| `APP._cityHidden` | `viewer/city.js:16` *(as `A.`)* | 4 | 16 |
| `APP._cityHideBuildingBboxes` | `viewer/city.js:17` *(as `A.`)* | 1 | 3 |
| `APP._cityLogMem` | `viewer/city.js:54` *(as `A.`)* | 1 | 3 |
| `APP._cityMemBudgetMB` | `viewer/city.js:86` *(as `A.`)* | 2 | 7 |
| `APP._cityMiss` | `viewer/city.js:240` *(as `A.`)* | 2 | 9 |
| `APP._cityNearestFirst` | `viewer/city.js:898` *(as `A.`)* | 1 | 1 |
| `APP._cityObjBytes` | `viewer/city.js:96` *(as `A.`)* | 1 | 2 |
| `APP._cityOrderBlastHits` | `viewer/city.js:855` *(as `A.`)* | 1 | 2 |
| `APP._cityPendingQueue` | `viewer/city.js:604` *(as `A.`)* | 5 | 12 |
| `APP._cityPreStreamIds` | `viewer/city.js:768` *(as `A.`)* | 2 | 3 |
| `APP._cityRayBlast` | `viewer/city.js:920` *(as `A.`)* | 1 | 2 |
| `APP._cityRayBlastCols` | `viewer/city.js:853` *(as `A.`)* | 1 | 2 |
| `APP._cityRayBlastRows` | `viewer/city.js:854` *(as `A.`)* | 1 | 2 |
| `APP._cityResidentBytes` | `viewer/city.js:105` *(as `A.`)* | 1 | 9 |
| `APP._cityResidentElems` | `viewer/city.js:106` *(as `A.`)* | 1 | 6 |
| `APP._cityResidentOrder` | `viewer/city.js:85` *(as `A.`)* | 2 | 16 |
| `APP._cityRestoreBboxes` | `viewer/city.js:43` *(as `A.`)* | 1 | 2 |
| `APP._cityRestoreBuildingBboxes` | `viewer/city.js:65` *(as `A.`)* | 1 | 1 |
| `APP._citySQL` | `viewer/streaming.js:4187` *(as `A.`)* | 1 | 5 |
| `APP._citySmallFirst` | `viewer/city.js:867` *(as `A.`)* | 1 | 3 |
| `APP._citySmallThreshold` | `viewer/city.js:584` *(as `A.`)* | 1 | 3 |
| `APP._citySneak` | `viewer/city.js:582` *(as `A.`)* | 3 | 19 |
| `APP._citySneakEnabled` | `viewer/city.js:583` *(as `A.`)* | 1 | 1 |
| `APP._citySneakNext` | `viewer/city.js:966` *(as `A.`)* | 1 | 1 |
| `APP._cityStreamNext` | `viewer/city.js:975` *(as `A.`)* | 1 | 6 |
| `APP._cityStreamRows` | `viewer/city.js:957` *(as `A.`)* | 1 | 3 |
| `APP._cityTagAndBudget` | `viewer/city.js:111` *(as `A.`)* | 1 | 3 |
| `APP._civilFastStats` | `viewer/civil_sections.js:110` *(as `A.`)* | 1 | 1 |
| `APP._civilFilmOvC` | `viewer/fx_cinema_orbit.js:246` *(as `A.`)* | 2 | 4 |
| `APP._civilFilmOvDb` | `viewer/fx_cinema_orbit.js:246` *(as `A.`)* | 1 | 2 |
| `APP._civilGlowDotTex` | `viewer/tools.js:2107` *(as `A.`)* | 1 | 3 |
| `APP._civilGlowPts` | `viewer/tools.js:2089` *(as `A.`)* | 2 | 12 |
| `APP._civilGlowSync` | `viewer/tools.js:2124` *(as `A.`)* | 1 | 9 |
| `APP._civilLabels` | `viewer/tour.js:827` *(as `A.`)* | 2 | 12 |
| `APP._civilLampGlow` | `viewer/tools.js:2088` *(as `A.`)* | 1 | 3 |
| `APP._civilLens` | `viewer/civil_sections.js:679` *(as `A.`)* | 1 | 8 |
| `APP._civilLensWheel` | `viewer/civil_sections.js:525` *(as `A.`)* | 1 | 2 |
| `APP._civilLive` | `viewer/civil_sections.js:660` *(as `A.`)* | 1 | 13 |
| `APP._civilLiveReopen` | `viewer/civil_sections.js:662` *(as `A.`)* | 1 | 3 |
| `APP._civilLiveReset` | `viewer/civil_sections.js:661` *(as `A.`)* | 1 | 3 |
| `APP._civilModel` | `viewer/streaming.js:342` *(as `A.`)* | 1 | 5 |
| `APP._civilModelDb` | `viewer/streaming.js:342` *(as `A.`)* | 1 | 3 |
| `APP._civilProfileProgress` | `viewer/civil_sections.js:411` *(as `A.`)* | 1 | 2 |
| `APP._civilRayCount` | `viewer/civil_sections.js:114` *(as `A.`)* | 1 | 12 |
| `APP._civilRefLookLogged` | `viewer/streaming.js:2430` *(as `A.`)* | 1 | 2 |
| `APP._civilRouteTour` | `viewer/tour.js:918` *(as `A.`)* | 1 | 3 |
| `APP._civilRowOutline` | `viewer/streaming.js:1660` *(as `A.`)* | 1 | 3 |
| `APP._civilSection` | `viewer/civil_sections.js:169` *(as `A.`)* | 2 | 11 |
| `APP._civilSectionPoll` | `viewer/civil_sections.js:680` *(as `A.`)* | 1 | 1 |
| `APP._civilStd` | `viewer/chainage_grid.js:269` *(as `A.`)* | 3 | 7 |
| `APP._clashBackups` | `viewer/measure.js:400` *(as `A.`)* | 2 | 3 |
| `APP._clashBboxCloud` | `viewer/measure.js:1712` *(as `A.`)* | 2 | 8 |
| `APP._clashBboxMap` | `viewer/measure.js:1764` *(as `A.`)* | 1 | 6 |
| `APP._clashClickSeq` | `viewer/clash_matrix.js:299` *(as `A.`)* | 1 | 4 |
| `APP._clashDiff` | `viewer/clash_versions.js:67` *(as `A.`)* | 2 | 5 |
| `APP._clashDiscCache` | `viewer/clash_matrix.js:13` *(as `A.`)* | 1 | 7 |
| `APP._clashEnvelopes` | `viewer/clash_matrix.js:349` *(as `A.`)* | 3 | 5 |
| `APP._clashExistsPerPair` | `viewer/measure.js:228` *(as `A.`)* | 1 | 1 |
| `APP._clashFilmUpdateWarned` | `viewer/maxq_start.js:1729` *(as `A.`)* | 1 | 2 |
| `APP._clashHighlights` | `viewer/issues.js:201` *(as `A.`)* | 5 | 21 |
| `APP._clashHudHighlightLast` | `viewer/maxq_start.js:1177` *(as `A.`)* | 5 | 9 |
| `APP._clashIgnoreSet` | `viewer/measure.js:178` *(as `A.`)* | 1 | 4 |
| `APP._clashIndexFailed` | `viewer/measure.js:66` *(as `A.`)* | 1 | 5 |
| `APP._clashIndexSettle` | `viewer/measure.js:56` *(as `A.`)* | 1 | 6 |
| `APP._clashIndexText` | `viewer/measure.js:55` *(as `A.`)* | 1 | 4 |
| `APP._clashIndexWaiters` | `viewer/measure.js:53` *(as `A.`)* | 1 | 3 |
| `APP._clashIndexesReady` | `viewer/measure.js:45` *(as `A.`)* | 2 | 3 |
| `APP._clashLblDrawErrLogged` | `viewer/maxq_capture_stitch.js:262` *(as `A.`)* | 1 | 2 |
| `APP._clashLblErrLogged` | `viewer/maxq_start.js:1721` *(as `A.`)* | 1 | 2 |
| `APP._clashLblStopped` | `viewer/maxq_start.js:873` *(as `A.`)* | 2 | 3 |
| `APP._clashListDiv` | `viewer/measure.js:846` *(as `A.`)* | 5 | 105 |
| `APP._clashListNav` | `viewer/scene.js:2992` *(as `A.`)* | 1 | 4 |
| `APP._clashListPending` | `viewer/clash_matrix.js:298` *(as `A.`)* | 4 | 10 |
| `APP._clashLodUpdateFreq` | `viewer/measure.js:1713` *(as `A.`)* | 1 | 2 |
| `APP._clashMatrixDiv` | `viewer/clash_matrix.js:251` *(as `A.`)* | 7 | 65 |
| `APP._clashModeActive` | `viewer/measure.js:1711` *(as `A.`)* | 3 | 11 |
| `APP._clashOverlapBox` | `viewer/measure.js:466` *(as `A.`)* | 1 | 3 |
| `APP._clashPair` | `viewer/measure.js:423` *(as `A.`)* | 1 | 5 |
| `APP._clashPairBoxTotal` | `viewer/measure.js:373` *(as `A.`)* | 2 | 9 |
| `APP._clashPairCountKey` | `viewer/measure.js:358` *(as `A.`)* | 1 | 5 |
| `APP._clashPairKey` | `viewer/measure.js:462` *(as `A.`)* | 2 | 15 |
| `APP._clashPairOffset` | `viewer/clash_matrix.js:294` *(as `A.`)* | 7 | 8 |
| `APP._clashPoint` | `viewer/measure.js:477` *(as `A.`)* | 1 | 8 |
| `APP._clashProxMeshes` | `viewer/measure.js:1716` *(as `A.`)* | 4 | 8 |
| `APP._clashProxSet` | `viewer/measure.js:1715` *(as `A.`)* | 3 | 7 |
| `APP._clashRevealActive` | `viewer/measure.js:399` *(as `A.`)* | 4 | 12 |
| `APP._clashRtreeBuilding` | `viewer/measure.js:47` *(as `A.`)* | 3 | 4 |
| `APP._clashRtreeError` | `viewer/measure.js:52` *(as `A.`)* | 2 | 6 |
| `APP._clashRtreeReady` | `viewer/measure.js:46` *(as `A.`)* | 4 | 14 |
| `APP._clashRuleFamily` | `viewer/measure.js:177` *(as `A.`)* | 1 | 5 |
| `APP._clashRuleFor` | `viewer/measure.js:209` *(as `A.`)* | 1 | 3 |
| `APP._clashRules` | `viewer/measure.js:17` *(as `A.`)* | 2 | 7 |
| `APP._clashRulesLoading` | `viewer/measure.js:18` *(as `A.`)* | 4 | 5 |
| `APP._clashSeverity` | `viewer/measure.js:391` *(as `A.`)* | 1 | 7 |
| `APP._clashStatusCycle` | `viewer/measure.js:403` *(as `A.`)* | 1 | 2 |
| `APP._clashStatusKey` | `viewer/measure.js:412` *(as `A.`)* | 1 | 4 |
| `APP._clashStatusStyles` | `viewer/measure.js:404` *(as `A.`)* | 1 | 2 |
| `APP._clashStatuses` | `viewer/measure.js:415` *(as `A.`)* | 4 | 21 |
| `APP._clashThread` | `viewer/clash_open_request.js:144` *(as `A.`)* | 2 | 11 |
| `APP._clashTol` | `viewer/measure.js:900` *(as `A.`)* | 1 | 4 |
| `APP._clashTolerance` | `viewer/measure.js:205` *(as `A.`)* | 1 | 6 |
| `APP._clashWhereParts` | `viewer/measure.js:218` *(as `A.`)* | 1 | 8 |
| `APP._clearBboxPlaceholders` | `viewer/streaming.js:617` *(as `A.`)* | 1 | 5 |
| `APP._cloudPlane` | `viewer/scene.js:401` *(as `A.`)* | 1 | 1 |
| `APP._cloudTex` | `viewer/scene.js:402` *(as `A.`)* | 1 | 1 |
| `APP._collectAllMeshes` | `viewer/tools.js:729` *(as `A.`)* | 1 | 9 |
| `APP._colourTruthRollup` | `viewer/streaming.js:1581` *(as `A.`)* | 1 | 3 |
| `APP._composer` | `viewer/fx_composer.js:65` *(as `A.`)* | 3 | 117 |
| `APP._composerEnabled` | `viewer/fx_cinema_orbit.js:388` *(as `A.`)* | 10 | 16 |
| `APP._compositePhoto` | `viewer/sitecam.js:248` *(as `A.`)* | 1 | 4 |
| `APP._concrete` | — *phantom* | 0 | 2 |
| `APP._concreteStrength` | `viewer/streaming.js:1855` *(as `A.`)* | 1 | 7 |
| `APP._concreteTile` | `viewer/streaming.js:1856` *(as `A.`)* | 1 | 3 |
| `APP._concreteTileM` | — *phantom* | 0 | 2 |
| `APP._connectApplying` | `viewer/main.js:89` | 2 | 3 |
| `APP._consolidateBatched` | `viewer/streaming.js:4083` *(as `A.`)* | 1 | 3 |
| `APP._consolidateOpaqueOnly` | `viewer/maxq_start.js:147` *(as `A.`)* | 1 | 2 |
| `APP._costOdometerFinalFired` | `viewer/cpe_resource_panel.js:233` *(as `A.`)* | 2 | 3 |
| `APP._costOdometerOn` | `viewer/maxq_start.js:981` *(as `A.`)* | 1 | 3 |
| `APP._countClashesAsync` | `viewer/measure.js:363` *(as `A.`)* | 1 | 4 |
| `APP._countClashesRtree` | `viewer/clash_matrix.js:15` *(as `A.`)* | 1 | 5 |
| `APP._cpeAimFreezeOff` | `witness/witness_cpe_corr_brush.js:152` *(as `A.`)* | 6 | 7 |
| `APP._cpeBeat3GazeDebug` | `viewer/fx_cinema_path_plan.js:826` *(as `A.`)* | 1 | 10 |
| `APP._cpeBeat3PoseDebug` | `viewer/fx_cinema_path_plan.js:817` *(as `A.`)* | 1 | 2 |
| `APP._cpeCorrBranchOff` | `witness/witness_cpe_aim_retire.js:322` *(as `A.`)* | 4 | 5 |
| `APP._cpeCorrectionsDebug` | `viewer/fx_cinema_path_plan.js:811` *(as `A.`)* | 1 | 7 |
| `APP._cpeGazeClearDebug` | `viewer/fx_cinema_path_plan.js:843` *(as `A.`)* | 1 | 8 |
| `APP._cpePinZonesDebug` | `viewer/fx_cinema_path_plan.js:563` *(as `A.`)* | 1 | 6 |
| `APP._cpeRevealLeakAt` | `viewer/fx_cpe_reveal_bands.js:570` *(as `A.`)* | 1 | 3 |
| `APP._cpeRevealLightsOff` | `viewer/maxq_start.js:1737` *(as `A.`)* | 1 | 5 |
| `APP._cpeRevealLightsOffLast` | `viewer/maxq_start.js:1739` *(as `A.`)* | 1 | 2 |
| `APP._cpeRevealSavedHidden` | `viewer/fx_cpe_reveal_bands.js:482` *(as `A.`)* | 3 | 6 |
| `APP._cpeRevealVisualKey` | `viewer/fx_cpe_reveal_bands.js:483` *(as `A.`)* | 2 | 7 |
| `APP._cpeViewfinderRender` | — *phantom* | 0 | 6 |
| `APP._createIsSOTrx` | `erp/idempiere.html:5941` | 1 | 1 |
| `APP._createMovementType` | `erp/idempiere.html:5949` | 1 | 1 |
| `APP._csmLastFit` | `viewer/fx_sun_shadow.js:1044` *(as `A.`)* | 1 | 1 |
| `APP._csmNearFix` | — *phantom* | 0 | 1 |
| `APP._csmUncovered` | `viewer/fx_sun_shadow.js:974` *(as `A.`)* | 2 | 4 |
| `APP._csvExportInProgress` | `viewer/clash_report.js:9` *(as `A.`)* | 5 | 6 |
| `APP._currentClashPairLabel` | `viewer/clash_matrix.js:321` *(as `A.`)* | 3 | 14 |
| `APP._currentClashRules` | `viewer/issues.js:199` *(as `A.`)* | 5 | 15 |
| `APP._currentClashStorey` | `viewer/measure.js:1605` *(as `A.`)* | 2 | 8 |
| `APP._currentClashViewIdx` | `viewer/measure.js:533` *(as `A.`)* | 1 | 32 |
| `APP._currentClashes` | `viewer/clash_matrix.js:320` *(as `A.`)* | 10 | 64 |
| `APP._dbPersistUrl` | `viewer/streaming.js:4342` *(as `A.`)* | 2 | 14 |
| `APP._dbReopenLine` | `viewer/streaming.js:1546` *(as `A.`)* | 1 | 3 |
| `APP._debugForceGhostLensOwned` | `viewer/nf_highlight_cost.js:390` *(as `A.`)* | 1 | 7 |
| `APP._debugGhostLensOwned` | `viewer/nf_highlight_cost.js:395` *(as `A.`)* | 1 | 4 |
| `APP._decodeHash` | `viewer/streaming.js:3012` *(as `A.`)* | 1 | 6 |
| `APP._deepLinkCamOverride` | `viewer/issues.js:207` *(as `A.`)* | 3 | 5 |
| `APP._diffToVoRows` | `viewer/diff.js:350` *(as `A.`)* | 1 | 2 |
| `APP._dimClear` | `scripts/probe_dim_cue_demo.js:116` *(as `A.`)* | 1 | 2 |
| `APP._dimDrawCue` | `scripts/probe_dim_cue_demo.js:90` *(as `A.`)* | 1 | 2 |
| `APP._dimNaNLogged` | `viewer/cpe_flythru_cues.js:422` *(as `A.`)* | 1 | 2 |
| `APP._dimPickTargets` | `scripts/probe_dim_cue_demo.js:75` *(as `A.`)* | 1 | 2 |
| `APP._dimTargetFor` | `scripts/probe_dim_cue_demo.js:42` *(as `A.`)* | 1 | 4 |
| `APP._dismissClashes` | `viewer/measure.js:1085` *(as `A.`)* | 1 | 20 |
| `APP._dlodBboxGeo` | `viewer/scene.js:479` *(as `A.`)* | 1 | 2 |
| `APP._dlodEnabled` | `viewer/dlod.js:14` *(as `A.`)* | 4 | 30 |
| `APP._dlodFrame` | `viewer/dlod.js:15` *(as `A.`)* | 9 | 11 |
| `APP._dlodPaused` | `viewer/dlod.js:16` *(as `A.`)* | 1 | 2 |
| `APP._dlodSlots` | `viewer/streaming.js:20` *(as `A.`)* | 1 | 4 |
| `APP._dlodStillHold` | `viewer/fx_photo_staging.js:78` *(as `A.`)* | 2 | 4 |
| `APP._dlodStillWanted` | `viewer/dlod.js:113` *(as `A.`)* | 3 | 6 |
| `APP._doMeasureClick` | `viewer/measure.js:1202` *(as `A.`)* | 1 | 2 |
| `APP._doReportBug` | `viewer/helpers.js:241` *(as `A.`)* | 1 | 6 |
| `APP._docEnv` | `viewer/doc_canvas.js:566` *(as `A.`)* | 1 | 32 |
| `APP._doorXYCache` | `viewer/streaming.js:3137` *(as `A.`)* | 1 | 3 |
| `APP._downloadClashSnag` | `viewer/clash_snag.js:244` *(as `A.`)* | 1 | 4 |
| `APP._downloadRuleReport` | `viewer/rule_checklist.js:350` *(as `A.`)* | 1 | 2 |
| `APP._drawBboxPlaceholders` | `viewer/streaming.js:549` *(as `A.`)* | 1 | 9 |
| `APP._drawMiniQR` | `viewer/sitecam.js:235` *(as `A.`)* | 1 | 2 |
| `APP._drawStroke` | `viewer/sitecam.js:366` *(as `A.`)* | 1 | 3 |
| `APP._driveBtn` | `viewer/navigate_engine.js:69` *(as `A.`)* | 5 | 15 |
| `APP._driveBtnWasActive` | `viewer/sitecam.js:154` *(as `A.`)* | 2 | 5 |
| `APP._driveHoldCount` | `viewer/walk.js:469` *(as `A.`)* | 2 | 4 |
| `APP._driveHoldInterval` | `viewer/walk.js:468` *(as `A.`)* | 4 | 8 |
| `APP._editedKeys` | `viewer/scene.js:666` *(as `A.`)* | 1 | 2 |
| `APP._egressRulesCache` | — *phantom* | 0 | 2 |
| `APP._egressRulesSource` | — *phantom* | 0 | 1 |
| `APP._elementOverlay` | `viewer/measure.js:1287` *(as `A.`)* | 1 | 5 |
| `APP._elementVariant` | `viewer/streaming.js:836` *(as `A.`)* | 1 | 4 |
| `APP._emberEnabled` | `viewer/fx_still_refine.js:750` *(as `A.`)* | 1 | 2 |
| `APP._ensureClashIndexes` | `viewer/measure.js:87` *(as `A.`)* | 1 | 7 |
| `APP._ensureRoomsInflight` | `viewer/nf_tree_lens.js:446` *(as `A.`)* | 2 | 8 |
| `APP._enterClashMode` | `viewer/measure.js:1720` *(as `A.`)* | 1 | 2 |
| `APP._entourageVariant` | `viewer/streaming.js:644` *(as `A.`)* | 1 | 5 |
| `APP._envCache` | — *phantom* | 0 | 2 |
| `APP._envMap` | `viewer/fx_photo_staging.js:159` *(as `A.`)* | 4 | 31 |
| `APP._envMapHdriActive` | `viewer/fx_photo_staging.js:158` *(as `A.`)* | 2 | 5 |
| `APP._envMapThrottle` | `viewer/scene.js:321` *(as `A.`)* | 2 | 4 |
| `APP._envmapStompStats` | `viewer/scene.js:238` *(as `A.`)* | 1 | 1 |
| `APP._erpParams` | `viewer/scene.js:1738` *(as `A.`)* | 1 | 3 |
| `APP._escCardDrawErrLogged` | `viewer/maxq_capture_stitch.js:503` *(as `A.`)* | 1 | 2 |
| `APP._escDrawErrLogged` | `viewer/maxq_capture_stitch.js:241` *(as `A.`)* | 1 | 2 |
| `APP._escFrameWarned` | `viewer/maxq_start.js:2300` *(as `A.`)* | 1 | 2 |
| `APP._escLoggedFull` | `viewer/maxq_start.js:2304` *(as `A.`)* | 1 | 2 |
| `APP._escRouteHudSuppress` | `viewer/cpe_escape_route.js:1357` *(as `A.`)* | 2 | 5 |
| `APP._evictOldest` | `viewer/scene.js:694` *(as `A.`)* | 1 | 3 |
| `APP._ewInfer` | `viewer/earthworks_overlay.js:148` *(as `A.`)* | 1 | 1 |
| `APP._ewRowSets` | `viewer/earthworks_overlay.js:193` *(as `A.`)* | 1 | 1 |
| `APP._exitClashMode` | `viewer/measure.js:1811` *(as `A.`)* | 1 | 8 |
| `APP._exportBuildingDb` | `viewer/scene.js:994` *(as `A.`)* | 2 | 20 |
| `APP._exportCSVBackground` | `viewer/clash_report.js:392` *(as `A.`)* | 1 | 5 |
| `APP._exportClashReport` | `viewer/clash_report.js:16` *(as `A.`)* | 1 | 4 |
| `APP._exportInProgress` | `viewer/clash_report.js:8` *(as `A.`)* | 5 | 7 |
| `APP._exportMenuIfc` | `viewer/export_menu.js:188` *(as `A.`)* | 1 | 1 |
| `APP._exportMenuState` | `viewer/export_menu.js:187` *(as `A.`)* | 1 | 1 |
| `APP._facadeWarmCool` | `viewer/fx_composer.js:484` *(as `A.`)* | 3 | 4 |
| `APP._fieldTrace` | — *phantom* | 0 | 3 |
| `APP._filmBounceOff` | — *phantom* | 0 | 1 |
| `APP._filmConsolidated` | `viewer/maxq_start.js:147` *(as `A.`)* | 1 | 2 |
| `APP._filmEnvCaptures` | `viewer/fx_photo_staging.js:629` *(as `A.`)* | 1 | 3 |
| `APP._filmEnvShot` | `viewer/fx_photo_staging.js:628` *(as `A.`)* | 1 | 2 |
| `APP._filmExpOff` | — *phantom* | 0 | 1 |
| `APP._filmExpSnapAt` | `viewer/fx_photo_staging.js:619` *(as `A.`)* | 1 | 3 |
| `APP._filmExposureStep` | `viewer/fx_photo_staging.js:651` *(as `A.`)* | 1 | 3 |
| `APP._filmFieldOn` | `viewer/fx_photo_staging.js:613` *(as `A.`)* | 1 | 7 |
| `APP._filmFillRestore` | `viewer/fx_photo_staging.js:70` *(as `A.`)* | 1 | 5 |
| `APP._filmFitPrecompute` | `viewer/fx_sun_shadow.js:1069` *(as `A.`)* | 1 | 2 |
| `APP._filmGateLastSl` | `viewer/fx_photo_staging.js:619` *(as `A.`)* | 1 | 3 |
| `APP._filmGeomWhole` | `viewer/maxq_start.js:1580` *(as `A.`)* | 1 | 2 |
| `APP._filmGeomWhyLast` | `viewer/maxq_start.js:1581` *(as `A.`)* | 1 | 2 |
| `APP._filmInheritOff` | — *phantom* | 0 | 1 |
| `APP._filmLampDataN` | `viewer/tools.js:2855` *(as `A.`)* | 1 | 2 |
| `APP._filmLayers` | `viewer/cpe_drawn_services.js:45` *(as `A.`)* | 1 | 3 |
| `APP._filmLogCompact` | `viewer/maxq_start.js:59` *(as `A.`)* | 1 | 3 |
| `APP._filmMirrorOn` | `viewer/fx_photo_staging.js:630` *(as `A.`)* | 1 | 2 |
| `APP._filmParity` | `viewer/fx_photo_staging.js:62` *(as `A.`)* | 3 | 27 |
| `APP._filmParityOff` | — *phantom* | 0 | 1 |
| `APP._filmParityShadowFit` | `viewer/fx_sun_shadow.js:1065` *(as `A.`)* | 1 | 3 |
| `APP._filmParityStep` | `viewer/fx_photo_staging.js:587` *(as `A.`)* | 1 | 7 |
| `APP._filmTnNow` | `viewer/fx_photo_staging.js:589` *(as `A.`)* | 1 | 3 |
| `APP._filmWinPullErr` | `viewer/maxq_capture_stitch.js:132` *(as `A.`)* | 1 | 2 |
| `APP._filmWinPullN` | `viewer/maxq_capture_stitch.js:131` *(as `A.`)* | 1 | 2 |
| `APP._findRefreshTree` | `viewer/nf_tree_lens.js:134` *(as `A.`)* | 1 | 9 |
| `APP._findingsHudSuppress` | `viewer/cpe_storey_reveal.js:2469` *(as `A.`)* | 5 | 6 |
| `APP._fitPanelToViewport` | `viewer/panels.js:311` *(as `A.`)* | 2 | 4 |
| `APP._fixFacePatch` | `viewer/tools.js:1467` *(as `A.`)* | 1 | 2 |
| `APP._fixFaceU` | `viewer/tools.js:1465` *(as `A.`)* | 1 | 6 |
| `APP._fixtureEmissiveCount` | `viewer/fx_still_refine.js:925` *(as `A.`)* | 1 | 1 |
| `APP._fixtureFaceApply` | `viewer/tools.js:1525` *(as `A.`)* | 1 | 3 |
| `APP._fixtureFaceLast` | `viewer/tools.js:1645` *(as `A.`)* | 1 | 1 |
| `APP._fixtureFaceRestore` | `viewer/tools.js:1648` *(as `A.`)* | 1 | 3 |
| `APP._flushBboxBatched` | `viewer/streaming.js:3909` *(as `A.`)* | 1 | 2 |
| `APP._flushDue` | `viewer/streaming.js:2868` *(as `A.`)* | 3 | 5 |
| `APP._flushInstanced` | `viewer/streaming.js:3294` *(as `A.`)* | 1 | 3 |
| `APP._flyPreparing` | `viewer/tour.js:70` *(as `A.`)* | 3 | 6 |
| `APP._flyToClash` | `viewer/measure.js:530` *(as `A.`)* | 1 | 17 |
| `APP._flyToClashPair` | `viewer/measure.js:550` *(as `A.`)* | 1 | 3 |
| `APP._flyoutBeatsWarned` | `viewer/maxq_capture_stitch.js:226` *(as `A.`)* | 1 | 2 |
| `APP._flythruCueWarned` | `viewer/maxq_start.js:1692` *(as `A.`)* | 1 | 2 |
| `APP._flythruCuesLast` | `viewer/cpe_flythru_cues.js:553` *(as `A.`)* | 1 | 4 |
| `APP._flythruDatumAtWarned` | `viewer/maxq_start.js:1662` *(as `A.`)* | 1 | 2 |
| `APP._flythruDatumLast` | `viewer/cpe_flythru_datum.js:519` *(as `A.`)* | 2 | 7 |
| `APP._flythruDatumOn` | `viewer/maxq_start.js:974` *(as `A.`)* | 1 | 7 |
| `APP._flythruDatumWarned` | `viewer/maxq_capture_stitch.js:181` *(as `A.`)* | 1 | 2 |
| `APP._flythruDimWarned` | `viewer/maxq_capture_stitch.js:192` *(as `A.`)* | 1 | 2 |
| `APP._flythruFilmSec` | `viewer/maxq_start.js:1691` *(as `A.`)* | 2 | 6 |
| `APP._flythruFilmSecFull` | `viewer/maxq_start.js:973` *(as `A.`)* | 1 | 2 |
| `APP._forceNoMerge` | `viewer/streaming.js:543` *(as `A.`)* | 2 | 3 |
| `APP._formatGps` | `viewer/sitecam.js:48` *(as `A.`)* | 1 | 8 |
| `APP._formatIssueGps` | `viewer/issues.js:87` *(as `A.`)* | 1 | 3 |
| `APP._formatTimestamp` | `viewer/sitecam.js:58` *(as `A.`)* | 1 | 8 |
| `APP._frLamps` | `viewer/maxq_start.js:2169` *(as `A.`)* | 1 | 2 |
| `APP._frameQa` | `viewer/maxq_capture_stitch.js:628` *(as `A.`)* | 2 | 12 |
| `APP._freezeAnim` | `viewer/lp_hud.js:318` *(as `A.`)* | 1 | 2 |
| `APP._freezeAnimKey` | `viewer/lp_hud.js:322` *(as `A.`)* | 1 | 3 |
| `APP._freezeBand` | `viewer/lp_hud.js:310` *(as `A.`)* | 1 | 1 |
| `APP._freezeBandsOn` | `viewer/lp_hud.js:310` *(as `A.`)* | 1 | 1 |
| `APP._freezePerfOn` | `viewer/maxq_start.js:661` *(as `A.`)* | 1 | 9 |
| `APP._frontSideClasses` | `viewer/streaming.js:1649` *(as `A.`)* | 1 | 3 |
| `APP._gapFillDb` | `viewer/nf_tree_lens.js:472` *(as `A.`)* | 1 | 2 |
| `APP._geoDbDrop` | `viewer/streaming.js:3146` *(as `A.`)* | 1 | 3 |
| `APP._geoDbDropped` | `viewer/streaming.js:3104` *(as `A.`)* | 4 | 16 |
| `APP._geoDbUrl` | `viewer/streaming.js:4413` *(as `A.`)* | 1 | 6 |
| `APP._geoForReport` | `viewer/streaming.js:3201` *(as `A.`)* | 1 | 3 |
| `APP._geoForStats` | `viewer/streaming.js:3035` *(as `A.`)* | 1 | 4 |
| `APP._geoFromBatch` | `viewer/streaming.js:3179` *(as `A.`)* | 1 | 2 |
| `APP._geoKeep` | `viewer/streaming.js:3105` *(as `A.`)* | 1 | 3 |
| `APP._geoLru` | `viewer/streaming.js:3032` *(as `A.`)* | 1 | 6 |
| `APP._geoLruBytes` | `viewer/streaming.js:3033` *(as `A.`)* | 2 | 7 |
| `APP._geoLruMax` | `viewer/streaming.js:3034` *(as `A.`)* | 1 | 4 |
| `APP._geoReopen` | `viewer/streaming.js:3110` *(as `A.`)* | 3 | 7 |
| `APP._geoTables` | `viewer/streaming.js:3167` *(as `A.`)* | 2 | 6 |
| `APP._getAllIssues` | `viewer/issues.js:56` *(as `A.`)* | 1 | 17 |
| `APP._getAutoStageState` | `viewer/fx_still_refine.js:1206` *(as `A.`)* | 1 | 1 |
| `APP._getCamBimInfo` | `viewer/sitecam.js:37` *(as `A.`)* | 1 | 6 |
| `APP._getCinemaPathEdit` | `viewer/fx_cinema_orbit.js:141` *(as `A.`)* | 1 | 27 |
| `APP._getImport` | `viewer/import.js:609` *(as `A.`)* | 1 | 8 |
| `APP._getMarkupBlob` | `viewer/sitecam.js:443` *(as `A.`)* | 2 | 9 |
| `APP._getMaterial` | `viewer/streaming.js:1690` *(as `A.`)* | 1 | 21 |
| `APP._getPhotoSkyline` | `viewer/fx_still_refine.js:716` *(as `A.`)* | 1 | 10 |
| `APP._getPhotoSparkles` | `viewer/fx_still_refine.js:715` *(as `A.`)* | 1 | 1 |
| `APP._getStaffageInstances` | `viewer/fx_props_staffage.js:1268` *(as `A.`)* | 1 | 9 |
| `APP._ghostAutoHeldLogged` | `viewer/navigate_find.js:61` *(as `A.`)* | 1 | 2 |
| `APP._ghostGlass` | `viewer/ghostglass.js:310` | 1 | 13 |
| `APP._ghostPending` | `viewer/tools.js:463` *(as `A.`)* | 1 | 4 |
| `APP._giCaptureErrLogged` | `viewer/maxq_capture_stitch.js:110` *(as `A.`)* | 1 | 2 |
| `APP._giComposer` | `viewer/effects_gi_poc.js:11` *(as `A.`)* | 5 | 17 |
| `APP._giComposerActive` | `viewer/effects_gi_poc.js:12` *(as `A.`)* | 5 | 27 |
| `APP._giFilmArmed` | `viewer/maxq_start.js:1778` *(as `A.`)* | 2 | 4 |
| `APP._giN8aoPass` | `viewer/effects_gi_poc.js:86` *(as `A.`)* | 1 | 22 |
| `APP._glowSpriteCount` | — *phantom* | 0 | 6 |
| `APP._glowSpriteEnabled` | `scripts/probe_glow_sprite.js:112` | 1 | 1 |
| `APP._goThere` | `viewer/go_there.js:453` *(as `A.`)* | 1 | 14 |
| `APP._goThereButton` | `viewer/measure.js:486` *(as `A.`)* | 1 | 3 |
| `APP._goThereRoute` | `viewer/go_there.js:469` *(as `A.`)* | 1 | 8 |
| `APP._goThereSteps` | `viewer/go_there.js:471` *(as `A.`)* | 1 | 2 |
| `APP._goldenHue` | `viewer/tools.js:727` *(as `A.`)* | 1 | 2 |
| `APP._grMemo` | `viewer/tour.js:284` *(as `A.`)* | 3 | 7 |
| `APP._gradeOff` | `scripts/probe_grade_hdr.js:37` | 2 | 2 |
| `APP._gradePass` | — *phantom* | 0 | 2 |
| `APP._gridGroup` | — *phantom* | 0 | 1 |
| `APP._gridOverlayState` | `viewer/grid_overlay.js:1897` *(as `A.`)* | 1 | 13 |
| `APP._groundAlbedoGain` | `viewer/fx_photo_staging.js:120` *(as `A.`)* | 3 | 14 |
| `APP._groundCfgDefault` | `viewer/tools.js:175` *(as `A.`)* | 1 | 5 |
| `APP._groundConfig` | `viewer/tools.js:184` *(as `A.`)* | 3 | 9 |
| `APP._groundDetailMean` | `viewer/tools.js:256` *(as `A.`)* | 2 | 7 |
| `APP._groundSolidColor` | `viewer/tools.js:188` *(as `A.`)* | 2 | 6 |
| `APP._groundTexCache` | `viewer/tools.js:185` *(as `A.`)* | 1 | 7 |
| `APP._groundTexKey` | `viewer/tools.js:186` *(as `A.`)* | 2 | 8 |
| `APP._groundUserPicked` | `viewer/tools.js:187` *(as `A.`)* | 2 | 3 |
| `APP._groundWetnessOverride` | `viewer/fx_sun_shadow.js:1518` *(as `A.`)* | 2 | 9 |
| `APP._groupBy` | `viewer/tools.js:746` *(as `A.`)* | 1 | 17 |
| `APP._guidToMesh` | `viewer/measure.js:1177` *(as `A.`)* | 1 | 1 |
| `APP._hasBbox` | `viewer/streaming.js:401` *(as `A.`)* | 6 | 20 |
| `APP._hasBuildingCol` | `viewer/streaming.js:272` *(as `A.`)* | 1 | 14 |
| `APP._hasMatNameCol` | `viewer/streaming.js:303` *(as `A.`)* | 1 | 2 |
| `APP._hasMultiDraw` | `viewer/scene.js:76` *(as `A.`)* | 2 | 4 |
| `APP._hbaAttendanceLog` | `viewer/hba_lens.js:262` *(as `A.`)* | 1 | 14 |
| `APP._hbaAttendanceSpec` | `viewer/hba_lens.js:387` *(as `A.`)* | 1 | 11 |
| `APP._hbaBomSpec` | `viewer/hba_lens.js:395` *(as `A.`)* | 1 | 6 |
| `APP._hbaClassFilter` | — *phantom* | 0 | 1 |
| `APP._hbaEmpResourceMap` | `viewer/hba_lens.js:386` *(as `A.`)* | 1 | 4 |
| `APP._hbaLeaveSpec` | `viewer/hba_lens.js:291` *(as `A.`)* | 1 | 3 |
| `APP._hbaOccupancyLog` | `viewer/hba_lens.js:255` *(as `A.`)* | 1 | 9 |
| `APP._hbaPayrollSpec` | `viewer/hba_lens.js:281` *(as `A.`)* | 2 | 8 |
| `APP._hbaPeriod` | — *phantom* | 0 | 5 |
| `APP._hbaRequestLog` | `viewer/hba_lens.js:273` *(as `A.`)* | 1 | 6 |
| `APP._hbaResourceSpec` | `viewer/hba_lens.js:306` *(as `A.`)* | 1 | 6 |
| `APP._hbaRoomFootprint` | `viewer/hba_lens.js:220` *(as `A.`)* | 1 | 4 |
| `APP._hbaRoomMembers` | `viewer/hba_lens.js:232` *(as `A.`)* | 3 | 20 |
| `APP._hbaRooms` | `viewer/hba_lens.js:225` *(as `A.`)* | 2 | 29 |
| `APP._hbaSpaceClass` | `viewer/hba_lens.js:206` *(as `A.`)* | 1 | 2 |
| `APP._hbaStoreyOf` | `viewer/hba_lens.js:225` *(as `A.`)* | 2 | 11 |
| `APP._hbaTenancySpec` | `viewer/hba_lens.js:298` *(as `A.`)* | 2 | 16 |
| `APP._hereDoc` | `viewer/whats_here.js:39` *(as `A.`)* | 1 | 1 |
| `APP._hereTalk` | — *phantom* | 0 | 2 |
| `APP._highlightMesh` | `viewer/measure.js:1435` *(as `A.`)* | 1 | 2 |
| `APP._historyOpened` | `viewer/streaming.js:2691` *(as `A.`)* | 1 | 4 |
| `APP._hoverNameState` | `viewer/hover_name.js:221` *(as `A.`)* | 1 | 4 |
| `APP._hq` | `viewer/issues.js:406` *(as `A.`)* | 1 | 18 |
| `APP._hrCost` | `viewer/tm_lifecycle_api.js:444` *(as `app.`)* | 2 | 24 |
| `APP._hudCompositeAlphaSample` | `viewer/maxq_capture_stitch.js:40` *(as `A.`)* | 1 | 2 |
| `APP._hudLayoutFocusWitness` | `viewer/maxq_capture_stitch.js:43` *(as `A.`)* | 1 | 3 |
| `APP._hudLayoutRects` | `viewer/maxq_capture_stitch.js:39` *(as `A.`)* | 3 | 9 |
| `APP._hudLayoutRegister` | `viewer/maxq_capture_stitch.js:41` *(as `A.`)* | 1 | 17 |
| `APP._hudLayoutWitness` | `viewer/maxq_capture_stitch.js:42` *(as `A.`)* | 1 | 5 |
| `APP._hudRowYield` | `viewer/maxq_capture_stitch.js:369` *(as `A.`)* | 2 | 2 |
| `APP._hudRowYieldLogged` | `viewer/maxq_capture_stitch.js:370` *(as `A.`)* | 2 | 3 |
| `APP._hudStackBottom` | `viewer/maxq_capture_stitch.js:614` *(as `A.`)* | 1 | 2 |
| `APP._ifcExportLast` | `viewer/ifc_export_shared.js:176` *(as `A.`)* | 1 | 6 |
| `APP._ilArcOffLast` | `viewer/maxq_start.js:1591` *(as `A.`)* | 1 | 2 |
| `APP._ilBoundaryLogged` | `viewer/maxq_start.js:1556` *(as `A.`)* | 3 | 4 |
| `APP._ilPastStick` | `viewer/maxq_start.js:1524` *(as `A.`)* | 1 | 2 |
| `APP._ilPastTopout` | `viewer/maxq_start.js:1554` *(as `A.`)* | 1 | 1 |
| `APP._ilWitnessKey` | `viewer/maxq_start.js:2194` *(as `A.`)* | 2 | 3 |
| `APP._imHeurLast` | `viewer/tools.js:2817` *(as `A.`)* | 1 | 2 |
| `APP._inLoadPathComposite` | `viewer/maxq_capture_stitch.js:528` *(as `A.`)* | 2 | 2 |
| `APP._indoorBeatsAtWarned` | `viewer/maxq_start.js:1688` *(as `A.`)* | 1 | 2 |
| `APP._indoorBeatsWarned` | `viewer/maxq_capture_stitch.js:220` *(as `A.`)* | 1 | 2 |
| `APP._infoCardDiv` | `viewer/measure.js:1178` *(as `A.`)* | 6 | 13 |
| `APP._initMarkupListeners` | `viewer/sitecam.js:401` *(as `A.`)* | 1 | 3 |
| `APP._initSnagTable` | `viewer/helpers.js:462` *(as `A.`)* | 1 | 3 |
| `APP._instDiscMixed` | `viewer/streaming.js:3531` *(as `A.`)* | 1 | 6 |
| `APP._instDiscUniform` | `viewer/streaming.js:3530` *(as `A.`)* | 1 | 7 |
| `APP._instMepMixed` | `viewer/streaming.js:3494` *(as `A.`)* | 2 | 5 |
| `APP._instMepUniform` | `viewer/streaming.js:3495` *(as `A.`)* | 2 | 5 |
| `APP._instRgbaSplit` | `viewer/streaming.js:3396` *(as `A.`)* | 2 | 9 |
| `APP._installGroundShader` | `viewer/tools.js:257` *(as `A.`)* | 1 | 2 |
| `APP._installMergedRaycast` | `viewer/streaming.js:3231` *(as `A.`)* | 1 | 2 |
| `APP._instanceGuids` | `viewer/streaming.js:536` *(as `A.`)* | 2 | 12 |
| `APP._instanceMeta` | `viewer/nf_room.js:96` *(as `A.`)* | 3 | 198 |
| `APP._interiorLightsOff` | `viewer/maxq_start.js:1590` *(as `A.`)* | 3 | 13 |
| `APP._invalidateRoomGraph` | `viewer/nf_tree_lens.js:779` *(as `A.`)* | 1 | 3 |
| `APP._isAuthoredMatName` | `viewer/streaming.js:752` *(as `A.`)* | 1 | 12 |
| `APP._isExporterPlaceholder` | `viewer/streaming.js:758` *(as `A.`)* | 1 | 10 |
| `APP._isMobile` | `viewer/streaming.js:537` *(as `A.`)* | 1 | 21 |
| `APP._isPhotoGlossyMat` | `viewer/fx_sun_shadow.js:475` *(as `A.`)* | 1 | 12 |
| `APP._isWebGPU` | `viewer/scene.js:119` *(as `A.`)* | 1 | 3 |
| `APP._isWhiteMat` | `viewer/tools.js:719` *(as `A.`)* | 1 | 1 |
| `APP._issueBackToList` | `viewer/issues.js:262` *(as `A.`)* | 1 | 3 |
| `APP._jsonRegistry` | `viewer/panels.js:2668` *(as `A.`)* | 1 | 2 |
| `APP._lampCapFarM` | `viewer/tools.js:2613` *(as `A.`)* | 4 | 9 |
| `APP._lampCapLast` | `viewer/tools.js:2697` *(as `A.`)* | 1 | 2 |
| `APP._lampCapListLogged` | `viewer/tools.js:2689` *(as `A.`)* | 1 | 2 |
| `APP._lampChurnPrev` | `viewer/tools.js:2935` *(as `A.`)* | 1 | 2 |
| `APP._lampData` | `viewer/sourced_light.js:861` *(as `A.`)* | 4 | 29 |
| `APP._lampDataKey` | `viewer/tools.js:2852` *(as `A.`)* | 1 | 2 |
| `APP._lampDataLastLine` | `viewer/tools.js:2858` *(as `A.`)* | 1 | 2 |
| `APP._lampDataOn` | `viewer/fx_photo_staging.js:275` *(as `A.`)* | 5 | 25 |
| `APP._lampDataUsed` | `viewer/fx_photo_staging.js:811` *(as `A.`)* | 2 | 4 |
| `APP._lampShadowClear` | `viewer/tools.js:2530` *(as `A.`)* | 1 | 5 |
| `APP._lampShadowKey` | `viewer/tools.js:2529` *(as `A.`)* | 3 | 4 |
| `APP._lampShadowLast` | `viewer/tools.js:2569` *(as `A.`)* | 1 | 2 |
| `APP._lampShadowLights` | `viewer/tools.js:2528` *(as `A.`)* | 2 | 9 |
| `APP._lampShadowPick` | `viewer/tools.js:2536` *(as `A.`)* | 1 | 2 |
| `APP._lampShapeMetrics` | `viewer/tools.js:1427` *(as `A.`)* | 1 | 1 |
| `APP._lampZonePick` | `viewer/tools.js:2501` *(as `A.`)* | 1 | 2 |
| `APP._lampZoneTable` | `viewer/tools.js:2431` *(as `A.`)* | 1 | 3 |
| `APP._lampZoneTableCache` | `viewer/tools.js:2447` *(as `A.`)* | 1 | 2 |
| `APP._lampZoneView` | `viewer/tools.js:2460` *(as `A.`)* | 1 | 2 |
| `APP._lampsSum` | `viewer/maxq_start.js:57` *(as `A.`)* | 3 | 5 |
| `APP._lastClashLodUpdate` | `viewer/measure.js:1714` *(as `A.`)* | 2 | 3 |
| `APP._lastFlushIdx` | `viewer/streaming.js:450` *(as `A.`)* | 4 | 7 |
| `APP._lastGoodFrameBlob` | `viewer/maxq_start.js:2376` *(as `A.`)* | 1 | 3 |
| `APP._lastMeasureItem` | `viewer/measure.js:1376` *(as `A.`)* | 1 | 1 |
| `APP._lastMeasureTap` | `viewer/picking.js:178` *(as `A.`)* | 2 | 4 |
| `APP._lastPickCenter` | `viewer/picking.js:235` *(as `A.`)* | 4 | 4 |
| `APP._lastPickGuid` | `viewer/picking.js:235` *(as `A.`)* | 5 | 7 |
| `APP._leanTimersArmed` | `viewer/fx_still_refine.js:1085` *(as `A.`)* | 1 | 3 |
| `APP._leaveAsk` | `viewer/walk.js:31` *(as `A.`)* | 2 | 5 |
| `APP._ledgerTickerDrawWarned` | `viewer/maxq_capture_stitch.js:535` *(as `A.`)* | 1 | 2 |
| `APP._lensflare` | `viewer/scene.js:450` *(as `A.`)* | 1 | 15 |
| `APP._libHasNormals` | `viewer/streaming.js:18` *(as `A.`)* | 5 | 18 |
| `APP._lightFieldByBuilding` | `viewer/scene.js:2197` *(as `A.`)* | 1 | 4 |
| `APP._lightZoneInnerR` | `viewer/tests/witness_sourced_stack.js:51` | 1 | 3 |
| `APP._linearBeatWarned` | `viewer/maxq_capture_stitch.js:205` *(as `A.`)* | 1 | 2 |
| `APP._loadClashRules` | `viewer/measure.js:20` *(as `A.`)* | 1 | 14 |
| `APP._loadClashStatuses` | `viewer/measure.js:443` *(as `A.`)* | 1 | 2 |
| `APP._loadGroundConfig` | `viewer/tools.js:190` *(as `A.`)* | 1 | 3 |
| `APP._loadNavigateRaw` | `viewer/main.js:161` | 1 | 2 |
| `APP._loadNightFixtures` | `viewer/tools.js:1798` *(as `A.`)* | 1 | 3 |
| `APP._loadPathAllElseObjects` | `viewer/lp_geom_pick.js:536` *(as `A.`)* | 1 | 1 |
| `APP._loadPathArmFrameThisFrame` | `viewer/lp_apply_restore.js:108` *(as `A.`)* | 2 | 3 |
| `APP._loadPathArmFrameTn` | `viewer/lp_build.js:166` *(as `A.`)* | 2 | 2 |
| `APP._loadPathArmTFilm` | `viewer/lp_apply_restore.js:94` *(as `A.`)* | 1 | 2 |
| `APP._loadPathArmTnMatch` | `viewer/lp_build.js:166` *(as `A.`)* | 3 | 4 |
| `APP._loadPathBackdropAppliedBlackOnce` | `viewer/lp_backdrop_diag.js:184` *(as `A.`)* | 2 | 3 |
| `APP._loadPathBackdropExpected` | `viewer/lp_backdrop_diag.js:296` *(as `A.`)* | 1 | 1 |
| `APP._loadPathBackdropFadeT` | `viewer/lp_backdrop_diag.js:294` *(as `A.`)* | 1 | 1 |
| `APP._loadPathBackdropSnapshot` | `viewer/lp_backdrop_diag.js:295` *(as `A.`)* | 1 | 1 |
| `APP._loadPathBackdropWitness` | `viewer/lp_backdrop_diag.js:296` *(as `A.`)* | 1 | 1 |
| `APP._loadPathBuildChainClones` | `viewer/lp_chain.js:616` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardAssemble` | `viewer/lp_hud.js:674` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardDayNumber` | `viewer/lp_hud.js:673` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardInFrame` | `viewer/lp_hud.js:675` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardOverlapsLadders` | `viewer/lp_hud.js:675` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardRect` | `viewer/lp_hud.js:674` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCardWitness` | `viewer/lp_hud.js:676` *(as `A.`)* | 1 | 1 |
| `APP._loadPathChainBears` | `viewer/lp_chain.js:318` *(as `A.`)* | 1 | 1 |
| `APP._loadPathChainDescendInfo` | `viewer/lp_chain.js:439` *(as `A.`)* | 1 | 1 |
| `APP._loadPathChainDrawnInfo` | `viewer/lp_chain.js:443` *(as `A.`)* | 1 | 1 |
| `APP._loadPathChainStoreySpan` | `viewer/lp_chain.js:315` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCheapCandidateRank` | `viewer/lp_geom_pick.js:804` *(as `A.`)* | 1 | 1 |
| `APP._loadPathClassForGuid` | `viewer/lp_geom_pick.js:319` *(as `A.`)* | 1 | 1 |
| `APP._loadPathClonesWitness` | `viewer/lp_chain.js:611` *(as `A.`)* | 1 | 1 |
| `APP._loadPathCrossOverlapCount` | `viewer/lp_hud.js:165` *(as `A.`)* | 1 | 1 |
| `APP._loadPathDebugSetLp` | `viewer/lp_chain.js:617` *(as `A.`)* | 1 | 1 |
| `APP._loadPathDiagRaycast` | `viewer/lp_backdrop_diag.js:325` *(as `A.`)* | 1 | 5 |
| `APP._loadPathDiagRaycastFired` | `viewer/maxq_capture_stitch.js:148` *(as `A.`)* | 1 | 2 |
| `APP._loadPathDiagSample` | `viewer/lp_backdrop_diag.js:404` *(as `A.`)* | 1 | 3 |
| `APP._loadPathDisposeChainClones` | `viewer/lp_chain.js:616` *(as `A.`)* | 1 | 1 |
| `APP._loadPathDrawInfoCard` | `viewer/lp_hud.js:771` *(as `A.`)* | 1 | 1 |
| `APP._loadPathDrawWarned` | `viewer/lp_hud.js:834` *(as `A.`)* | 2 | 4 |
| `APP._loadPathExtentAlongDir` | `viewer/lp_geom_pick.js:730` *(as `A.`)* | 1 | 1 |
| `APP._loadPathFacingFaceSamples` | `viewer/lp_geom_pick.js:629` *(as `A.`)* | 1 | 1 |
| `APP._loadPathFadeSecFor` | `viewer/lp_backdrop_diag.js:307` *(as `A.`)* | 1 | 4 |
| `APP._loadPathFadeT` | `viewer/lp_backdrop_diag.js:304` *(as `A.`)* | 1 | 1 |
| `APP._loadPathFocusLastResult` | `viewer/lp_build.js:420` *(as `A.`)* | 1 | 2 |
| `APP._loadPathFreeVerticalSpan` | `viewer/lp_hud.js:165` *(as `A.`)* | 1 | 1 |
| `APP._loadPathHoldFrameActive` | `viewer/maxq_start.js:1605` *(as `A.`)* | 1 | 12 |
| `APP._loadPathHudAlpha` | `viewer/maxq_start.js:1618` *(as `A.`)* | 3 | 11 |
| `APP._loadPathInstanceWorldBox` | `viewer/lp_geom_pick.js:118` *(as `A.`)* | 1 | 3 |
| `APP._loadPathIsBuildingElementObj` | `viewer/lp_geom_pick.js:497` *(as `A.`)* | 1 | 3 |
| `APP._loadPathIsSolid` | `viewer/lp_build.js:555` *(as `A.`)* | 1 | 1 |
| `APP._loadPathLadderLayout` | `viewer/lp_hud.js:163` *(as `A.`)* | 1 | 1 |
| `APP._loadPathLadderLayoutBesideStack` | `viewer/lp_hud.js:137` *(as `A.`)* | 1 | 1 |
| `APP._loadPathMemberPxHeight` | `viewer/lp_chain.js:444` *(as `A.`)* | 1 | 1 |
| `APP._loadPathMemberUnoccluded` | `viewer/lp_geom_pick.js:629` *(as `A.`)* | 1 | 1 |
| `APP._loadPathMidHoldThisFrame` | `viewer/lp_apply_restore.js:461` *(as `A.`)* | 2 | 8 |
| `APP._loadPathMinVerticalGap` | `viewer/lp_hud.js:164` *(as `A.`)* | 1 | 1 |
| `APP._loadPathNaiveLayout` | `viewer/lp_hud.js:163` *(as `A.`)* | 1 | 1 |
| `APP._loadPathPick` | `viewer/lp_chain.js:439` *(as `A.`)* | 1 | 1 |
| `APP._loadPathPickTwoStacks` | `viewer/lp_geom_pick.js:1023` *(as `A.`)* | 1 | 1 |
| `APP._loadPathPrintChainWitness` | `viewer/lp_chain.js:443` *(as `A.`)* | 1 | 1 |
| `APP._loadPathProjectAABB` | `viewer/lp_geom_pick.js:242` *(as `A.`)* | 1 | 1 |
| `APP._loadPathProjectAABBLive` | `viewer/lp_geom_pick.js:242` *(as `A.`)* | 1 | 1 |
| `APP._loadPathRankAndCapForScoring` | `viewer/lp_geom_pick.js:804` *(as `A.`)* | 1 | 1 |
| `APP._loadPathRankValid` | `viewer/lp_chain.js:439` *(as `A.`)* | 1 | 1 |
| `APP._loadPathRaycastUniverse` | `viewer/lp_geom_pick.js:460` *(as `A.`)* | 1 | 1 |
| `APP._loadPathRectsOverlapCount` | `viewer/lp_hud.js:164` *(as `A.`)* | 1 | 1 |
| `APP._loadPathReleaseTFilm` | `viewer/lp_apply_restore.js:495` *(as `A.`)* | 1 | 2 |
| `APP._loadPathResetRayCache` | `viewer/lp_geom_pick.js:461` *(as `A.`)* | 1 | 1 |
| `APP._loadPathResolveChainInfo` | `viewer/lp_chain.js:444` *(as `A.`)* | 1 | 1 |
| `APP._loadPathRestoreCount` | `viewer/lp_apply_restore.js:496` *(as `A.`)* | 1 | 6 |
| `APP._loadPathRevealStackStep` | `viewer/lp_build.js:554` *(as `A.`)* | 1 | 1 |
| `APP._loadPathReverseGuidFor` | `viewer/lp_geom_pick.js:460` *(as `A.`)* | 1 | 1 |
| `APP._loadPathSampleCountFor` | `viewer/lp_geom_pick.js:630` *(as `A.`)* | 1 | 1 |
| `APP._loadPathScoreChain` | `viewer/lp_geom_pick.js:710` *(as `A.`)* | 1 | 1 |
| `APP._loadPathScreenAreaPxLive` | `viewer/lp_geom_pick.js:265` *(as `A.`)* | 1 | 1 |
| `APP._loadPathScreenRectPx` | `viewer/lp_geom_pick.js:658` *(as `A.`)* | 1 | 1 |
| `APP._loadPathSearchHoldPoint` | `viewer/lp_geom_pick.js:119` *(as `A.`)* | 1 | 1 |
| `APP._loadPathShortClassLabel` | `viewer/lp_hud.js:672` *(as `A.`)* | 1 | 1 |
| `APP._loadPathSolidSetFor` | `viewer/lp_build.js:555` *(as `A.`)* | 1 | 1 |
| `APP._loadPathSourceInstance` | `viewer/lp_geom_pick.js:118` *(as `A.`)* | 1 | 1 |
| `APP._loadPathStackCardLine` | `viewer/lp_hud.js:673` *(as `A.`)* | 1 | 1 |
| `APP._loadPathStackCmp` | `viewer/lp_geom_pick.js:760` *(as `A.`)* | 1 | 1 |
| `APP._loadPathStackFragment` | `viewer/lp_hud.js:672` *(as `A.`)* | 1 | 1 |
| `APP._loadPathStackInfoPanelMaxH` | `viewer/lp_hud.js:208` *(as `A.`)* | 1 | 1 |
| `APP._loadPathStackWitness` | `viewer/lp_build.js:554` *(as `A.`)* | 1 | 1 |
| `APP._loadPathUnderHud` | `viewer/lp_geom_pick.js:658` *(as `A.`)* | 1 | 1 |
| `APP._loadPathVisibleWitness` | `viewer/lp_chain.js:618` *(as `A.`)* | 1 | 1 |
| `APP._loadPathVisualRev` | `viewer/lp_apply_restore.js:70` *(as `A.`)* | 3 | 8 |
| `APP._loadPathWindow` | `viewer/lp_build.js:163` *(as `A.`)* | 4 | 16 |
| `APP._loadPrebake` | `viewer/scene.js:2180` *(as `A.`)* | 1 | 3 |
| `APP._loadRvtOpen` | `viewer/scene.js:1683` *(as `A.`)* | 1 | 4 |
| `APP._longPressFired` | `viewer/measure.js:1144` *(as `A.`)* | 4 | 5 |
| `APP._longPressTimer` | `viewer/measure.js:1143` *(as `A.`)* | 7 | 15 |
| `APP._lp129BackdropApplyLogCount` | `viewer/lp_backdrop_diag.js:197` *(as `A.`)* | 1 | 4 |
| `APP._lp129PostReleaseFrameCount` | `viewer/maxq_capture_stitch.js:577` *(as `A.`)* | 2 | 13 |
| `APP._lpCamDirN` | `viewer/maxq_start.js:2355` *(as `A.`)* | 1 | 5 |
| `APP._lpContext` | — *phantom* | 0 | 1 |
| `APP._lpDebugHidden` | `viewer/lp_apply_restore.js:356` *(as `A.`)* | 1 | 3 |
| `APP._lpStackOnly` | `viewer/lp_apply_restore.js:283` *(as `A.`)* | 2 | 3 |
| `APP._lpTwins` | — *phantom* | 0 | 2 |
| `APP._mainPillActions` | — *phantom* | 0 | 1 |
| `APP._makeDraggable` | `viewer/measure.js:14` *(as `A.`)* | 1 | 21 |
| `APP._markupActive` | `viewer/sitecam.js:333` *(as `A.`)* | 4 | 6 |
| `APP._markupBaseImage` | `viewer/clash_snag.js:102` *(as `A.`)* | 3 | 4 |
| `APP._markupCanvas` | `viewer/sitecam.js:405` *(as `A.`)* | 1 | 2 |
| `APP._markupColor` | `viewer/sitecam.js:330` *(as `A.`)* | 2 | 3 |
| `APP._markupListenersSet` | `viewer/clash_snag.js:105` *(as `A.`)* | 4 | 5 |
| `APP._markupStart` | `viewer/sitecam.js:334` *(as `A.`)* | 1 | 1 |
| `APP._markupStrokes` | `viewer/clash_snag.js:103` *(as `A.`)* | 3 | 6 |
| `APP._markupTool` | `viewer/sitecam.js:329` *(as `A.`)* | 2 | 8 |
| `APP._matCache` | `viewer/streaming.js:534` *(as `A.`)* | 7 | 70 |
| `APP._matNameCol` | `viewer/streaming.js:302` *(as `A.`)* | 6 | 13 |
| `APP._maxqActive` | `viewer/maxq_start.js:56` *(as `A.`)* | 10 | 93 |
| `APP._mcKeep` | `viewer/streaming.js:3060` *(as `A.`)* | 1 | 2 |
| `APP._mcRelease` | `viewer/streaming.js:3061` *(as `A.`)* | 1 | 2 |
| `APP._measureBoxWarned` | `viewer/maxq_capture_stitch.js:281` *(as `A.`)* | 1 | 2 |
| `APP._measureCardLast` | `viewer/maxq_start.js:872` *(as `A.`)* | 2 | 3 |
| `APP._measureClickTimer` | `viewer/measure.js:1142` *(as `A.`)* | 6 | 14 |
| `APP._measureFirstHit` | `viewer/measure.js:1221` *(as `A.`)* | 1 | 2 |
| `APP._measureFirstMesh` | `viewer/measure.js:1220` *(as `A.`)* | 3 | 3 |
| `APP._measureItem` | `viewer/measure.js:1312` *(as `A.`)* | 1 | 4 |
| `APP._mepDiscAlbedo` | `viewer/streaming.js:931` *(as `A.`)* | 1 | 10 |
| `APP._mepHueClasses` | `viewer/streaming.js:725` *(as `A.`)* | 1 | 5 |
| `APP._mepHueCounts` | `viewer/streaming.js:2032` *(as `A.`)* | 2 | 5 |
| `APP._mepHueDisc` | `viewer/streaming.js:871` *(as `A.`)* | 3 | 4 |
| `APP._mepHueEligible` | `viewer/streaming.js:926` *(as `A.`)* | 1 | 8 |
| `APP._mepHueOff` | `viewer/tests/witness_mep_color_photoreal.js:179` *(as `A.`)* | 5 | 8 |
| `APP._mepHueRollup` | `viewer/streaming.js:1480` *(as `A.`)* | 1 | 3 |
| `APP._mepNameHint` | `viewer/streaming.js:667` *(as `A.`)* | 1 | 8 |
| `APP._mepProxyDisc` | `viewer/streaming.js:925` *(as `A.`)* | 1 | 1 |
| `APP._mepProxyOff` | — *phantom* | 0 | 1 |
| `APP._mepServiceColour` | `viewer/streaming.js:889` *(as `A.`)* | 1 | 4 |
| `APP._mepSmoothDone` | `viewer/fx_photo_staging.js:526` *(as `A.`)* | 2 | 5 |
| `APP._mepSmoothSpans` | `viewer/streaming.js:86` *(as `A.`)* | 1 | 2 |
| `APP._mepSpecificTrade` | `viewer/streaming.js:848` *(as `A.`)* | 1 | 1 |
| `APP._mepTradeHue` | `viewer/streaming.js:850` *(as `A.`)* | 1 | 2 |
| `APP._mergeActive` | `viewer/streaming.js:3818` *(as `A.`)* | 2 | 5 |
| `APP._mergeDbIntoScene` | `viewer/scene.js:1307` *(as `A.`)* | 1 | 7 |
| `APP._mergeLogged` | `viewer/streaming.js:3332` *(as `A.`)* | 2 | 3 |
| `APP._mergeNewGuids` | `viewer/scene.js:1280` *(as `A.`)* | 1 | 3 |
| `APP._mergeOverride` | `viewer/streaming.js:3321` *(as `A.`)* | 1 | 3 |
| `APP._mergePending` | `viewer/scene.js:1418` *(as `A.`)* | 3 | 32 |
| `APP._mergeQueueTopUp` | `viewer/scene.js:1289` *(as `A.`)* | 1 | 3 |
| `APP._mergeSplitDbIntoScene` | `viewer/scene.js:1431` *(as `A.`)* | 1 | 2 |
| `APP._mergeStreamNext` | `viewer/scene.js:1548` *(as `A.`)* | 1 | 5 |
| `APP._mergeTopUp` | `viewer/scene.js:1301` *(as `A.`)* | 1 | 6 |
| `APP._mergedIndex` | `viewer/streaming.js:2972` *(as `A.`)* | 2 | 11 |
| `APP._mergedMeta` | `viewer/streaming.js:2971` *(as `A.`)* | 2 | 44 |
| `APP._mergedRayStats` | `viewer/streaming.js:2975` *(as `A.`)* | 1 | 6 |
| `APP._meshArea` | `viewer/measure.js:1385` *(as `A.`)* | 1 | 4 |
| `APP._meshSlimLoadLogged` | `viewer/streaming.js:2791` *(as `A.`)* | 1 | 2 |
| `APP._meshVolume` | `viewer/measure.js:1426` *(as `A.`)* | 1 | 1 |
| `APP._metaGen` | `viewer/city.js:164` *(as `A.`)* | 5 | 27 |
| `APP._metalPbrLogged` | `viewer/streaming.js:1981` *(as `A.`)* | 1 | 2 |
| `APP._metalPbrOff` | `viewer/streaming.js:849` *(as `A.`)* | 1 | 8 |
| `APP._meterIsolating` | `viewer/sourced_light.js:1510` *(as `A.`)* | 2 | 3 |
| `APP._meterLast` | `viewer/fx_photo_staging.js:681` *(as `A.`)* | 4 | 13 |
| `APP._meterPrimeForced` | `viewer/sourced_light.js:1557` *(as `A.`)* | 1 | 4 |
| `APP._meterPrimeSkipped` | `viewer/sourced_light.js:1558` *(as `A.`)* | 1 | 4 |
| `APP._meterPrimed` | `viewer/sourced_light.js:1560` *(as `A.`)* | 1 | 2 |
| `APP._mirrorOwnMats` | `viewer/fx_sun_shadow.js:326` *(as `A.`)* | 2 | 5 |
| `APP._mobileRenderSkip` | `viewer/main.js:1059` | 2 | 4 |
| `APP._nav` | `viewer/navigate_engine.js:477` *(as `A.`)* | 1 | 47 |
| `APP._navLoadedBy` | `viewer/fx_cinema_orbit.js:375` *(as `A.`)* | 3 | 8 |
| `APP._navigateLoaded` | `viewer/main.js:156` | 3 | 47 |
| `APP._navigatePromise` | `viewer/main.js:163` | 1 | 4 |
| `APP._nightBakePool` | `viewer/tools.js:2584` *(as `A.`)* | 2 | 31 |
| `APP._nightBakeSlotByPos` | `viewer/tools.js:2585` *(as `A.`)* | 2 | 4 |
| `APP._nightControlsListener` | `viewer/tools.js:2266` *(as `A.`)* | 2 | 6 |
| `APP._nightFixtureList` | — *phantom* | 0 | 1 |
| `APP._nightFixturePositions` | `viewer/tools.js:1801` *(as `A.`)* | 3 | 5 |
| `APP._nightFixtureSource` | `viewer/tools.js:2079` *(as `A.`)* | 1 | 4 |
| `APP._nightFixtureWorldPositions` | `viewer/tools.js:2350` *(as `A.`)* | 1 | 27 |
| `APP._nightFixtures` | `viewer/tools.js:1234` *(as `A.`)* | 2 | 25 |
| `APP._nightGlowClasses` | `viewer/tools.js:2180` *(as `A.`)* | 1 | 5 |
| `APP._nightGlowMatKeys` | `viewer/tools.js:2178` *(as `A.`)* | 2 | 7 |
| `APP._nightGlowMats` | `viewer/tools.js:2177` *(as `A.`)* | 2 | 33 |
| `APP._nightGlowMatsDimmed` | `viewer/tools.js:2288` *(as `A.`)* | 2 | 4 |
| `APP._nightLightByPos` | `viewer/tools.js:2319` *(as `A.`)* | 2 | 27 |
| `APP._nightLightDecayDefault` | `viewer/tools.js:1719` *(as `A.`)* | 1 | 2 |
| `APP._nightLights` | `viewer/tools.js:1233` *(as `A.`)* | 5 | 40 |
| `APP._nightMaxLights` | `viewer/fx_still_refine.js:686` *(as `A.`)* | 4 | 13 |
| `APP._nightMaxLightsNav` | `viewer/tools.js:1254` *(as `A.`)* | 1 | 4 |
| `APP._nightMaxLightsStill` | `viewer/tools.js:1258` *(as `A.`)* | 1 | 6 |
| `APP._nightMixAmber` | `viewer/tools.js:1296` *(as `A.`)* | 1 | 2 |
| `APP._nightMixBlue` | `viewer/tools.js:1295` *(as `A.`)* | 1 | 3 |
| `APP._nightMode` | `viewer/tools.js:1232` *(as `A.`)* | 2 | 19 |
| `APP._nightNearFadeFloor` | `viewer/fx_still_refine.js:687` *(as `A.`)* | 5 | 16 |
| `APP._nightNearFadeFloorStill` | `viewer/tools.js:1261` *(as `A.`)* | 1 | 8 |
| `APP._nightPLScale` | `viewer/fx_photo_staging.js:237` *(as `A.`)* | 9 | 30 |
| `APP._nightPLScaleStaged` | `viewer/fx_photo_staging.js:238` *(as `A.`)* | 5 | 14 |
| `APP._nightPLScaleStill` | `viewer/tools.js:1271` *(as `A.`)* | 1 | 4 |
| `APP._nightPadLights` | `viewer/tools.js:2998` *(as `A.`)* | 1 | 7 |
| `APP._nightSaved` | `viewer/tools.js:1235` *(as `A.`)* | 2 | 29 |
| `APP._nightStillBoost` | `viewer/tools.js:1259` *(as `A.`)* | 1 | 5 |
| `APP._nightSyncPads` | `viewer/tools.js:2999` *(as `A.`)* | 1 | 4 |
| `APP._nightUpdateLights` | `viewer/tools.js:2576` *(as `A.`)* | 2 | 21 |
| `APP._nightWindowGlowClasses` | `viewer/tools.js:2215` *(as `A.`)* | 1 | 2 |
| `APP._nlpDiscMap` | `viewer/nlp.js:909` *(as `A.`)* | 1 | 1 |
| `APP._nlpExecute` | `viewer/nlp.js:761` *(as `A.`)* | 1 | 28 |
| `APP._normalsComputed` | `viewer/scene.js:2509` *(as `A.`)* | 2 | 5 |
| `APP._normalsPrecomputed` | `viewer/scene.js:2506` *(as `A.`)* | 2 | 5 |
| `APP._onResize` | `viewer/scene.js:2535` *(as `A.`)* | 1 | 4 |
| `APP._onStreamDone` | `viewer/main.js:952` | 1 | 4 |
| `APP._openDbBytes` | `viewer/scene.js:1564` *(as `A.`)* | 1 | 11 |
| `APP._openIfcFiles` | `viewer/scene.js:1645` *(as `A.`)* | 1 | 6 |
| `APP._openIssuesDB` | `viewer/issues.js:9` *(as `A.`)* | 1 | 18 |
| `APP._openJsonEditor` | `viewer/panels.js:2752` *(as `A.`)* | 1 | 3 |
| `APP._openRvtFiles` | `viewer/rvt_open.js:167` *(as `A.`)* | 2 | 17 |
| `APP._openSplitDbBytes` | `viewer/scene.js:1605` *(as `A.`)* | 1 | 4 |
| `APP._outlinePass` | `viewer/fx_composer.js:103` *(as `A.`)* | 2 | 28 |
| `APP._ovDrawErrLogged` | `viewer/maxq_capture_stitch.js:377` *(as `A.`)* | 1 | 2 |
| `APP._pairTolerance` | `viewer/measure.js:212` *(as `A.`)* | 1 | 7 |
| `APP._paletteMeshY` | `viewer/tools.js:761` *(as `A.`)* | 1 | 2 |
| `APP._pbShotCheck` | `viewer/lp_build.js:221` *(as `A.`)* | 1 | 2 |
| `APP._pendingBboxBuckets` | `viewer/streaming.js:2541` *(as `A.`)* | 2 | 9 |
| `APP._pendingClashSnag` | `viewer/clash_snag.js:8` *(as `A.`)* | 8 | 14 |
| `APP._pendingInstances` | `viewer/streaming.js:2838` *(as `A.`)* | 3 | 10 |
| `APP._pendingSnagInfo` | `viewer/sitecam.js:216` *(as `A.`)* | 2 | 4 |
| `APP._photoAutoStageOn` | `viewer/fx_still_refine.js:1213` *(as `A.`)* | 1 | 3 |
| `APP._photoDuskMood` | — *phantom* | 0 | 1 |
| `APP._photoFacadeLightsDbg` | — *phantom* | 0 | 1 |
| `APP._photoFillBase` | `viewer/fx_photo_staging.js:451` *(as `A.`)* | 2 | 9 |
| `APP._photoGroundAlbedoGain` | `viewer/fx_sun_shadow.js:404` *(as `A.`)* | 1 | 3 |
| `APP._photoMatteSkyEnv` | `viewer/fx_sun_shadow.js:476` *(as `A.`)* | 1 | 3 |
| `APP._photoPaintSeed` | `viewer/fx_photo_staging.js:89` *(as `A.`)* | 2 | 9 |
| `APP._photoPrewarm` | `viewer/fx_props_staffage.js:1715` *(as `A.`)* | 1 | 4 |
| `APP._photoPrewarmDone` | `viewer/fx_props_staffage.js:1717` *(as `A.`)* | 1 | 2 |
| `APP._photoStaffageGroup` | `viewer/fx_props_staffage.js:689` *(as `A.`)* | 1 | 3 |
| `APP._photoStagingOn` | `viewer/fx_photo_staging.js:58` *(as `A.`)* | 3 | 12 |
| `APP._pickAnchor` | — *phantom* | 0 | 1 |
| `APP._pickCue` | — *phantom* | 0 | 2 |
| `APP._pickIsolated` | `viewer/picking.js:20` *(as `A.`)* | 2 | 4 |
| `APP._pickOnScan` | — *phantom* | 0 | 2 |
| `APP._pickOnStep` | — *phantom* | 0 | 2 |
| `APP._pieLedgerOn` | `viewer/maxq_start.js:982` *(as `A.`)* | 1 | 3 |
| `APP._pillRun` | `viewer/scene.js:2801` *(as `A.`)* | 1 | 17 |
| `APP._plTopoutWant` | `viewer/fx_sun_shadow.js:228` *(as `A.`)* | 1 | 7 |
| `APP._placePanel` | `viewer/panels.js:278` *(as `A.`)* | 1 | 5 |
| `APP._placeTable` | `viewer/cpe_sun_compass.js:598` *(as `A.`)* | 3 | 15 |
| `APP._placeTableLoading` | `viewer/cpe_sun_compass.js:602` *(as `A.`)* | 1 | 4 |
| `APP._placeholderOff` | — *phantom* | 0 | 5 |
| `APP._pointerCount` | `viewer/picking.js:113` *(as `A.`)* | 3 | 9 |
| `APP._populateBusy` | `viewer/fx_props_staffage.js:1236` *(as `A.`)* | 4 | 8 |
| `APP._populatePitchHooked` | `viewer/fx_props_staffage.js:1671` *(as `A.`)* | 1 | 2 |
| `APP._porcelainKey` | `viewer/streaming.js:773` *(as `A.`)* | 1 | 7 |
| `APP._porcelainVariant` | `viewer/streaming.js:779` *(as `A.`)* | 1 | 2 |
| `APP._positionRows` | `viewer/streaming.js:4275` *(as `A.`)* | 2 | 8 |
| `APP._prebake` | `viewer/scene.js:2179` *(as `A.`)* | 3 | 12 |
| `APP._prebakeFnv` | `viewer/scene.js:2178` *(as `A.`)* | 1 | 7 |
| `APP._prebakeOut` | `viewer/scene.js:2179` *(as `A.`)* | 1 | 7 |
| `APP._prebakeRecord` | `viewer/scene.js:2194` *(as `A.`)* | 1 | 3 |
| `APP._prepareGraphTour` | `viewer/tour.js:113` *(as `A.`)* | 1 | 2 |
| `APP._probeAimDepth` | — *phantom* | 0 | 7 |
| `APP._progressiveFlush` | `viewer/streaming.js:2883` *(as `A.`)* | 1 | 3 |
| `APP._proxySubstance` | `viewer/streaming.js:818` *(as `A.`)* | 1 | 2 |
| `APP._proxySubstanceOff` | `viewer/streaming.js:813` *(as `A.`)* | 1 | 3 |
| `APP._proxyVariant` | `viewer/streaming.js:825` *(as `A.`)* | 1 | 3 |
| `APP._qualifyClashRows` | `viewer/measure.js:1078` *(as `A.`)* | 1 | 4 |
| `APP._queryClashesPair` | `viewer/measure.js:259` *(as `A.`)* | 1 | 5 |
| `APP._queryClashesPairAll` | `viewer/measure.js:380` *(as `A.`)* | 1 | 5 |
| `APP._queryClashesPairRtree` | `viewer/measure.js:271` *(as `A.`)* | 1 | 7 |
| `APP._r10BuildGeo` | `viewer/streaming.js:1176` *(as `A.`)* | 1 | 2 |
| `APP._r10Cost` | `viewer/streaming.js:1305` *(as `A.`)* | 1 | 3 |
| `APP._r10DepthCompiled` | `viewer/streaming.js:1259` *(as `A.`)* | 1 | 3 |
| `APP._r10DepthMat` | `viewer/streaming.js:1263` *(as `A.`)* | 1 | 11 |
| `APP._r10DepthMaterial` | `viewer/streaming.js:1249` *(as `A.`)* | 1 | 3 |
| `APP._r10Eligible` | `viewer/streaming.js:1129` *(as `A.`)* | 1 | 2 |
| `APP._r10GeoCache` | `viewer/streaming.js:1126` *(as `A.`)* | 2 | 5 |
| `APP._r10Guids` | `viewer/streaming.js:1128` *(as `A.`)* | 2 | 6 |
| `APP._r10MatArray` | `viewer/streaming.js:1216` *(as `A.`)* | 1 | 5 |
| `APP._r10MatCache` | `viewer/streaming.js:1234` *(as `A.`)* | 2 | 5 |
| `APP._r10Materials` | `viewer/streaming.js:1235` *(as `A.`)* | 1 | 2 |
| `APP._r10PaneAlpha` | `viewer/streaming.js:1142` *(as `A.`)* | 1 | 3 |
| `APP._r10Report` | `viewer/streaming.js:1266` *(as `A.`)* | 1 | 3 |
| `APP._r10ShadowReport` | `viewer/streaming.js:1287` *(as `A.`)* | 1 | 4 |
| `APP._r10Split` | `viewer/streaming.js:1158` *(as `A.`)* | 1 | 2 |
| `APP._r10St` | `viewer/streaming.js:1134` *(as `A.`)* | 1 | 5 |
| `APP._r10State` | `viewer/streaming.js:1127` *(as `A.`)* | 3 | 9 |
| `APP._rangeDb` | — *phantom* | 0 | 8 |
| `APP._rasterDb` | `viewer/go_there.js:369` *(as `A.`)* | 1 | 2 |
| `APP._rayAABB` | `viewer/city.js:909` *(as `A.`)* | 1 | 2 |
| `APP._reassertPhotoSparkles` | `viewer/fx_still_refine.js:717` *(as `A.`)* | 1 | 1 |
| `APP._recolorMesh` | `viewer/tools.js:736` *(as `A.`)* | 1 | 8 |
| `APP._redrawMarkup` | `viewer/sitecam.js:359` *(as `A.`)* | 1 | 4 |
| `APP._refreshClashList` | `viewer/measure.js:1069` *(as `A.`)* | 1 | 7 |
| `APP._refreshGroundBtns` | `viewer/panels.js:2056` *(as `A.`)* | 1 | 5 |
| `APP._registerBatchSlot` | `viewer/streaming.js:3210` *(as `A.`)* | 1 | 4 |
| `APP._registerInstanceSlot` | `viewer/streaming.js:3286` *(as `A.`)* | 1 | 3 |
| `APP._registerPanel` | `viewer/scene.js:3677` *(as `A.`)* | 1 | 1 |
| `APP._renderClashList` | `viewer/measure.js:751` *(as `A.`)* | 1 | 6 |
| `APP._renderIssueList` | `viewer/issues.js:95` *(as `A.`)* | 1 | 11 |
| `APP._renderPass` | `viewer/fx_composer.js:199` *(as `A.`)* | 1 | 1 |
| `APP._renderSnagStamps` | `viewer/helpers.js:481` *(as `A.`)* | 1 | 3 |
| `APP._renderTeamRows` | `viewer/issues.js:550` *(as `A.`)* | 1 | 5 |
| `APP._reopenQueued` | `viewer/streaming.js:1549` *(as `A.`)* | 2 | 4 |
| `APP._repairDegenerateNormals` | `viewer/streaming.js:2487` *(as `A.`)* | 1 | 3 |
| `APP._replyButton` | `viewer/measure.js:509` *(as `A.`)* | 1 | 5 |
| `APP._reportPairCounts` | `viewer/clash_report.js:11` *(as `A.`)* | 3 | 3 |
| `APP._resDrawErrLogged` | `viewer/maxq_capture_stitch.js:468` *(as `A.`)* | 1 | 2 |
| `APP._resHoldFrames` | `viewer/cpe_resource_panel.js:410` *(as `A.`)* | 2 | 7 |
| `APP._resHoldLogged` | `viewer/cpe_resource_panel.js:405` *(as `A.`)* | 2 | 3 |
| `APP._resPanelClRows` | `viewer/cpe_resource_panel.js:922` *(as `A.`)* | 2 | 2 |
| `APP._resPanelFrames` | `viewer/maxq_capture_stitch.js:464` *(as `A.`)* | 2 | 5 |
| `APP._resPanelOps` | `viewer/cpe_resource_panel.js:56` *(as `A.`)* | 1 | 3 |
| `APP._resPanelProjectEnd` | `viewer/cpe_resource_panel.js:56` *(as `A.`)* | 1 | 3 |
| `APP._resPanelProjectStart` | `viewer/cpe_resource_panel.js:56` *(as `A.`)* | 1 | 4 |
| `APP._resPanelRowFontPx` | `viewer/cpe_resource_panel.js:1514` *(as `A.`)* | 1 | 1 |
| `APP._resPanelShownRows` | `viewer/cpe_resource_panel.js:922` *(as `A.`)* | 2 | 2 |
| `APP._resWhyLogged` | `viewer/cpe_resource_panel.js:86` *(as `A.`)* | 1 | 2 |
| `APP._resetAllVisibility` | — *phantom* | 0 | 2 |
| `APP._resetMeshRegistries` | `viewer/streaming.js:2961` *(as `A.`)* | 1 | 4 |
| `APP._resourcePanelBox` | `viewer/cpe_resource_panel.js:337` *(as `A.`)* | 1 | 1 |
| `APP._resourcePanelCostLedgerRowsData` | `viewer/cpe_resource_panel.js:272` *(as `A.`)* | 1 | 1 |
| `APP._resourcePanelFit` | `viewer/cpe_resource_panel.js:334` *(as `A.`)* | 1 | 1 |
| `APP._resourcePanelPieCostLedgerRows` | `viewer/cpe_resource_panel.js:333` *(as `A.`)* | 1 | 1 |
| `APP._resourcePanelResetMaxRowsCache` | `viewer/cpe_resource_panel.js:142` *(as `A.`)* | 1 | 1 |
| `APP._resourcePanelScanMaxRows` | `viewer/cpe_resource_panel.js:141` *(as `A.`)* | 1 | 1 |
| `APP._restoreIsolation` | `viewer/picking.js:42` *(as `A.`)* | 1 | 1 |
| `APP._restoreStaffageInstances` | `viewer/fx_props_staffage.js:1284` *(as `A.`)* | 1 | 2 |
| `APP._restoreSunglass` | `viewer/tools.js:714` *(as `A.`)* | 1 | 2 |
| `APP._revalidateCache` | `viewer/scene.js:1806` *(as `A.`)* | 1 | 2 |
| `APP._revealClashes` | `viewer/measure.js:723` *(as `A.`)* | 1 | 6 |
| `APP._revealTrapN` | `viewer/fx_cpe_reveal_bands.js:610` *(as `A.`)* | 1 | 5 |
| `APP._riN` | `viewer/maxq_capture_stitch.js:94` *(as `A.`)* | 1 | 4 |
| `APP._roadPanelTn` | `viewer/maxq_start.js:1507` *(as `A.`)* | 3 | 5 |
| `APP._roadPanelsWarned` | `viewer/maxq_capture_stitch.js:524` *(as `A.`)* | 1 | 2 |
| `APP._roadReport` | `viewer/road_report.js:171` *(as `A.`)* | 1 | 4 |
| `APP._roadReportText` | `viewer/road_report.js:209` *(as `A.`)* | 1 | 2 |
| `APP._roadStdResult` | `viewer/road_standards.js:136` *(as `A.`)* | 1 | 1 |
| `APP._roadStdStd` | `viewer/road_standards.js:136` *(as `A.`)* | 1 | 1 |
| `APP._roleFilterIdx` | `viewer/panels.js:1119` *(as `A.`)* | 2 | 13 |
| `APP._roleFilterLabel` | `viewer/panels.js:1132` *(as `A.`)* | 1 | 3 |
| `APP._roomCycle` | `viewer/scene.js:2797` *(as `A.`)* | 1 | 1 |
| `APP._rowOutlines` | `viewer/streaming.js:1668` *(as `A.`)* | 2 | 10 |
| `APP._ruleChecklistActiveCategory` | `viewer/rule_checklist.js:321` *(as `A.`)* | 3 | 6 |
| `APP._ruleChecklistConfig` | `viewer/rule_checklist.js:320` *(as `A.`)* | 2 | 7 |
| `APP._ruleChecklistOpeners` | `viewer/rule_checklist.js:318` *(as `A.`)* | 1 | 6 |
| `APP._ruleFilmLastBoxPin` | `viewer/rule_findings_film.js:674` *(as `A.`)* | 1 | 1 |
| `APP._ruleFilmLastWave` | `viewer/rule_findings_film.js:582` *(as `A.`)* | 1 | 3 |
| `APP._ruleFilmLive` | `viewer/rule_findings_film.js:441` *(as `A.`)* | 2 | 4 |
| `APP._ruleFilmQueue` | `viewer/rule_findings_film.js:513` *(as `A.`)* | 1 | 1 |
| `APP._ruleFindingsFilmWarned` | `viewer/maxq_capture_stitch.js:232` *(as `A.`)* | 1 | 2 |
| `APP._ruleOverlay` | `viewer/rule_checklist.js:806` *(as `A.`)* | 1 | 4 |
| `APP._ruleProvenance` | `viewer/rule_checklist.js:806` *(as `A.`)* | 1 | 4 |
| `APP._ruleTintActive` | `viewer/rule_checklist.js:530` *(as `A.`)* | 3 | 6 |
| `APP._ruleTintAt` | `viewer/rule_checklist.js:608` *(as `A.`)* | 2 | 4 |
| `APP._ruleTintMeshes` | `viewer/rule_checklist.js:529` *(as `A.`)* | 3 | 17 |
| `APP._runSqlChunked` | `viewer/scene.js:2134` *(as `A.`)* | 1 | 4 |
| `APP._rvtAffirm` | `viewer/rvt_open.js:158` *(as `A.`)* | 1 | 2 |
| `APP._rvtInfo` | `viewer/scene.js:1722` *(as `A.`)* | 1 | 5 |
| `APP._rvtOpenLoaded` | `viewer/scene.js:1685` *(as `A.`)* | 2 | 5 |
| `APP._rvtRefuseOff` | `viewer/scene.js:1697` *(as `A.`)* | 1 | 3 |
| `APP._rvtSavedParamsLib` | `viewer/rvt_open.js:146` *(as `A.`)* | 1 | 3 |
| `APP._rvtShowPendingYellow` | `viewer/scene.js:1701` *(as `A.`)* | 1 | 3 |
| `APP._saveClashIssue` | `viewer/clash_snag.js:260` *(as `A.`)* | 1 | 4 |
| `APP._saveClashStatuses` | `viewer/measure.js:459` *(as `A.`)* | 1 | 2 |
| `APP._saveIssueToLog` | `viewer/issues.js:24` *(as `A.`)* | 1 | 4 |
| `APP._savedClearColor` | `viewer/tools.js:1207` *(as `A.`)* | 2 | 4 |
| `APP._savedGroundColor` | `viewer/tools.js:1215` *(as `A.`)* | 1 | 3 |
| `APP._sb` | `viewer/streaming.js:2896` *(as `A.`)* | 2 | 10 |
| `APP._sbLastFlushMs` | `viewer/streaming.js:2886` *(as `A.`)* | 2 | 5 |
| `APP._sceneBorrowed` | `viewer/gi_still.js:813` | 4 | 6 |
| `APP._scrubHide` | `viewer/tour.js:2041` *(as `A.`)* | 1 | 11 |
| `APP._scrubShow` | `viewer/tour.js:2031` *(as `A.`)* | 1 | 7 |
| `APP._scrubStop` | `viewer/tour.js:2052` *(as `A.`)* | 1 | 5 |
| `APP._scrubVisible` | `viewer/tour.js:2027` *(as `A.`)* | 1 | 9 |
| `APP._secMode` | `viewer/tools.js:490` *(as `A.`)* | 3 | 9 |
| `APP._sectionNav` | `viewer/panels.js:983` *(as `A.`)* | 1 | 3 |
| `APP._setBillboardImage` | `viewer/fx_props_staffage.js:1863` *(as `A.`)* | 1 | 1 |
| `APP._setGroundColor` | `viewer/tools.js:223` *(as `A.`)* | 1 | 15 |
| `APP._setGroundWetness` | `viewer/fx_sun_shadow.js:1533` *(as `A.`)* | 1 | 4 |
| `APP._setRuleChecklistCategory` | `viewer/rule_checklist.js:517` *(as `A.`)* | 1 | 4 |
| `APP._setTreeMode` | `viewer/nf_highlight_cost.js:396` *(as `A.`)* | 1 | 10 |
| `APP._shaderAsync` | `viewer/main.js:1006` | 1 | 3 |
| `APP._shadowFollowEnv` | `viewer/tools.js:1111` *(as `A.`)* | 1 | 2 |
| `APP._shadowFollowFn` | `viewer/tools.js:1141` *(as `A.`)* | 2 | 7 |
| `APP._shadowGroundKey` | `viewer/tools.js:1046` *(as `A.`)* | 2 | 9 |
| `APP._shadowInited` | `viewer/fx_sun_shadow.js:1112` *(as `A.`)* | 2 | 4 |
| `APP._shadowOn` | `viewer/tools.js:1045` *(as `A.`)* | 2 | 20 |
| `APP._shadowRestoreMat` | `viewer/fx_still_refine.js:429` *(as `A.`)* | 1 | 1 |
| `APP._shareClashSnag` | `viewer/clash_snag.js:115` *(as `A.`)* | 1 | 4 |
| `APP._shareLoaded` | `viewer/import.js:614` *(as `A.`)* | 1 | 2 |
| `APP._shellTrace` | — *phantom* | 0 | 1 |
| `APP._show4DWindow` | `viewer/nf_highlight_cost.js:567` *(as `A.`)* | 1 | 8 |
| `APP._showClashMatrix` | `viewer/clash_matrix.js:88` *(as `A.`)* | 1 | 5 |
| `APP._showClassCost` | `viewer/nf_highlight_cost.js:566` *(as `A.`)* | 1 | 1 |
| `APP._showIssueDetail` | `viewer/issues.js:147` *(as `A.`)* | 1 | 2 |
| `APP._showMergeModal` | `viewer/scene.js:1098` *(as `A.`)* | 1 | 3 |
| `APP._silModeFor` | `viewer/streaming.js:3089` *(as `A.`)* | 1 | 8 |
| `APP._silRecord` | `viewer/streaming.js:3094` *(as `A.`)* | 1 | 3 |
| `APP._silRefined` | `viewer/streaming.js:3096` *(as `A.`)* | 1 | 4 |
| `APP._silSeen` | `viewer/streaming.js:3095` *(as `A.`)* | 1 | 6 |
| `APP._singleBuildingName` | `viewer/streaming.js:290` *(as `A.`)* | 1 | 8 |
| `APP._siteStore` | `viewer/mission_processor.js:126` *(as `A.`)* | 1 | 5 |
| `APP._siteTaskRows` | `viewer/mission_processor.js:93` *(as `A.`)* | 1 | 2 |
| `APP._sky` | `viewer/scene.js:272` *(as `A.`)* | 1 | 74 |
| `APP._skyPortalLast` | `viewer/sky_portal.js:147` *(as `A.`)* | 2 | 2 |
| `APP._slForcePZ` | `viewer/tests/witness_sourced_crosswall.js:41` *(as `A.`)* | 2 | 5 |
| `APP._slLastOrder` | `viewer/sourced_light.js:898` *(as `A.`)* | 1 | 3 |
| `APP._slabBeatAtWarned` | `viewer/maxq_start.js:1671` *(as `A.`)* | 1 | 2 |
| `APP._slabBeatWarned` | `viewer/maxq_capture_stitch.js:214` *(as `A.`)* | 1 | 2 |
| `APP._snagClash` | `viewer/clash_snag.js:11` *(as `A.`)* | 1 | 2 |
| `APP._snagGroup` | `viewer/helpers.js:479` *(as `A.`)* | 2 | 9 |
| `APP._snagObserver` | `viewer/sitecam.js:22` *(as `A.`)* | 1 | 2 |
| `APP._solidMeshes` | `viewer/fx_props_staffage.js:582` *(as `A.`)* | 1 | 6 |
| `APP._sourcedCap` | `viewer/sourced_light.js:989` *(as `A.`)* | 3 | 28 |
| `APP._sourcedZoneAt` | `viewer/tests/witness_sourced_stack.js:56` *(as `A.`)* | 1 | 1 |
| `APP._speedZones` | `viewer/speed_zones.js:576` *(as `A.`)* | 2 | 19 |
| `APP._speedZonesTint` | `viewer/speed_zones.js:376` *(as `A.`)* | 2 | 3 |
| `APP._splitHasMeta` | `viewer/streaming.js:4336` *(as `A.`)* | 4 | 7 |
| `APP._ssaoPass` | `viewer/fx_composer.js:66` *(as `A.`)* | 2 | 21 |
| `APP._ssgiActive` | `viewer/effects_gi_poc.js:140` *(as `A.`)* | 4 | 17 |
| `APP._ssgiEffect` | `viewer/effects_gi_poc.js:315` *(as `A.`)* | 1 | 13 |
| `APP._staffageIsSeat` | `viewer/fx_props_staffage.js:1416` *(as `A.`)* | 1 | 1 |
| `APP._startFlyTour` | `viewer/tour.js:313` *(as `A.`)* | 1 | 3 |
| `APP._statTailFrames` | `viewer/maxq_start.js:871` *(as `A.`)* | 2 | 6 |
| `APP._statTailLogged` | `viewer/maxq_start.js:871` *(as `A.`)* | 2 | 3 |
| `APP._statTailRosterLogged` | `viewer/maxq_start.js:2089` *(as `A.`)* | 1 | 2 |
| `APP._statusBoxWarned` | `viewer/maxq_capture_stitch.js:491` *(as `A.`)* | 1 | 2 |
| `APP._stdMatClasses` | `viewer/streaming.js:1959` *(as `A.`)* | 1 | 6 |
| `APP._stillAOAdapter` | `viewer/fx_still_refine.js:428` *(as `A.`)* | 1 | 6 |
| `APP._stillAOPass` | `viewer/fx_still_refine.js:427` *(as `A.`)* | 1 | 1 |
| `APP._stillAlbedoCap` | — *phantom* | 0 | 2 |
| `APP._stillAo` | — *phantom* | 0 | 3 |
| `APP._stillAoLamps` | — *phantom* | 0 | 1 |
| `APP._stillBounceGain` | `viewer/tests/witness_gi_gain_dial.js:34` | 3 | 5 |
| `APP._stillBudget` | `viewer/maxq_infra.js:51` | 3 | 9 |
| `APP._stillCalib` | — *phantom* | 0 | 1 |
| `APP._stillCalibOn` | `viewer/fx_photo_staging.js:254` *(as `A.`)* | 1 | 6 |
| `APP._stillCalibSunI` | `viewer/fx_photo_staging.js:255` *(as `A.`)* | 1 | 17 |
| `APP._stillCalibSunLux` | `viewer/fx_photo_staging.js:255` *(as `A.`)* | 1 | 13 |
| `APP._stillCamInsideNow` | `viewer/fx_photo_staging.js:329` *(as `A.`)* | 4 | 9 |
| `APP._stillCamSrc` | `viewer/fx_sun_shadow.js:1759` *(as `A.`)* | 2 | 8 |
| `APP._stillCapCentre` | — *phantom* | 0 | 1 |
| `APP._stillCarryLast` | `viewer/gi_still.js:916` *(as `A.`)* | 1 | 1 |
| `APP._stillCascadeExtraUnits` | `viewer/fx_sun_shadow.js:821` *(as `A.`)* | 2 | 3 |
| `APP._stillContact` | — *phantom* | 0 | 1 |
| `APP._stillCove` | `viewer/sourced_light.js:1312` | 1 | 2 |
| `APP._stillCullOff` | `viewer/tests/witness_still_shadow_fit.js:48` *(as `A.`)* | 1 | 1 |
| `APP._stillExpMul` | — *phantom* | 0 | 2 |
| `APP._stillFaultGiLast` | `viewer/gi_still.js:1010` *(as `A.`)* | 1 | 2 |
| `APP._stillFaultLast` | `viewer/still_fault.js:187` *(as `A.`)* | 1 | 2 |
| `APP._stillFixFace` | `viewer/tools.js:1529` | 1 | 2 |
| `APP._stillFixNonLum` | — *phantom* | 0 | 1 |
| `APP._stillFloorContact` | — *phantom* | 0 | 2 |
| `APP._stillFloorFSmooth` | — *phantom* | 0 | 1 |
| `APP._stillFresnel` | `viewer/tests/witness_glass_fresnel.js:29` *(as `A.`)* | 1 | 3 |
| `APP._stillGiAlb` | — *phantom* | 0 | 1 |
| `APP._stillGiBound` | — *phantom* | 0 | 1 |
| `APP._stillGiRedist` | — *phantom* | 0 | 1 |
| `APP._stillGlassBlock` | — *phantom* | 0 | 1 |
| `APP._stillGlassEnv` | — *phantom* | 0 | 1 |
| `APP._stillGlassOpen` | `viewer/light_zones.js:1130` | 2 | 3 |
| `APP._stillGlassTone` | — *phantom* | 0 | 2 |
| `APP._stillGridBlend` | `viewer/tests/witness_z18_gridblend.js:79` | 1 | 3 |
| `APP._stillGroundLaw` | — *phantom* | 0 | 1 |
| `APP._stillGroundMode` | — *phantom* | 0 | 1 |
| `APP._stillGroundView` | `viewer/sourced_light.js:1090` | 1 | 2 |
| `APP._stillIr` | — *phantom* | 0 | 1 |
| `APP._stillIrColour` | — *phantom* | 0 | 1 |
| `APP._stillIrc` | — *phantom* | 0 | 1 |
| `APP._stillLampCap` | `viewer/sky_portal.js:134` *(as `A.`)* | 2 | 24 |
| `APP._stillLampCapNearest` | — *phantom* | 0 | 1 |
| `APP._stillLampData` | — *phantom* | 0 | 1 |
| `APP._stillLampDecayNow` | `viewer/fx_photo_staging.js:241` *(as `A.`)* | 2 | 11 |
| `APP._stillLampEn` | — *phantom* | 0 | 1 |
| `APP._stillLampMul` | `viewer/fx_photo_staging.js:259` *(as `A.`)* | 2 | 9 |
| `APP._stillLampRangeNow` | `viewer/fx_photo_staging.js:265` *(as `A.`)* | 2 | 8 |
| `APP._stillLampShadow` | — *phantom* | 0 | 2 |
| `APP._stillLampsOff` | `viewer/fx_photo_staging.js:339` *(as `A.`)* | 3 | 18 |
| `APP._stillLocalExp` | — *phantom* | 0 | 2 |
| `APP._stillLockOn` | `viewer/fx_still_refine.js:1333` *(as `A.`)* | 1 | 7 |
| `APP._stillLockRelease` | `viewer/fx_still_refine.js:1345` *(as `A.`)* | 1 | 1 |
| `APP._stillMeter` | `viewer/fx_photo_staging.js:257` *(as `A.`)* | 2 | 5 |
| `APP._stillMeterMode` | — *phantom* | 0 | 2 |
| `APP._stillObjContact` | — *phantom* | 0 | 2 |
| `APP._stillPortalSort` | — *phantom* | 0 | 1 |
| `APP._stillPortalsKeep` | — *phantom* | 0 | 1 |
| `APP._stillPoseLast` | `viewer/fx_photo_staging.js:548` *(as `A.`)* | 1 | 10 |
| `APP._stillRefineActive` | `viewer/fx_cinema_orbit.js:387` *(as `A.`)* | 8 | 97 |
| `APP._stillRefineBusy` | `viewer/fx_still_refine.js:530` *(as `A.`)* | 10 | 42 |
| `APP._stillRes` | `viewer/tests/witness_still_res.js:24` | 1 | 3 |
| `APP._stillResPreset` | `viewer/fx_still_refine.js:638` *(as `A.`)* | 1 | 3 |
| `APP._stillSSGIEnabled` | `viewer/effects_gi_poc.js:541` *(as `A.`)* | 1 | 2 |
| `APP._stillShadowCascade` | — *phantom* | 0 | 1 |
| `APP._stillShadowEdge` | — *phantom* | 0 | 1 |
| `APP._stillShadowFit` | `viewer/fx_photo_staging.js:529` | 2 | 4 |
| `APP._stillShadowRadius` | `viewer/tests/witness_still_shadow_fit.js:49` | 1 | 4 |
| `APP._stillShadowWide` | `viewer/fx_sun_shadow.js:724` *(as `A.`)* | 1 | 7 |
| `APP._stillShapeColour` | `viewer/fx_photo_staging.js:278` *(as `A.`)* | 2 | 4 |
| `APP._stillShellCull` | — *phantom* | 0 | 1 |
| `APP._stillShellReach` | — *phantom* | 0 | 2 |
| `APP._stillSkyExact` | `viewer/light_zones.js:1126` | 1 | 2 |
| `APP._stillSkyExactAll` | `viewer/light_zones.js:788` | 2 | 5 |
| `APP._stillSkyExactAllN` | — *phantom* | 0 | 1 |
| `APP._stillSkyExactAllShell` | — *phantom* | 0 | 1 |
| `APP._stillSkyExactCov` | — *phantom* | 0 | 1 |
| `APP._stillSkyField` | `viewer/sourced_light.js:1061` | 1 | 2 |
| `APP._stillSkyOcc` | `viewer/tests/witness_sky_occlusion.js:30` *(as `A.`)* | 1 | 3 |
| `APP._stillSkyOpenRoof` | — *phantom* | 0 | 1 |
| `APP._stillSkyShell` | `viewer/light_zones.js:1059` | 2 | 3 |
| `APP._stillSkySmooth` | `viewer/light_zones.js:810` | 1 | 2 |
| `APP._stillSpecSmooth` | `viewer/tests/witness_z18_gridblend.js:76` | 1 | 2 |
| `APP._stillSrgbFix` | — *phantom* | 0 | 2 |
| `APP._stillStageMsLast` | `viewer/fx_photo_staging.js:532` *(as `A.`)* | 1 | 3 |
| `APP._stillTorch` | — *phantom* | 0 | 1 |
| `APP._stillUnlitPts` | `viewer/still_fault.js:187` *(as `A.`)* | 1 | 1 |
| `APP._stillWindowGlowOff` | `viewer/fx_photo_staging.js:332` *(as `A.`)* | 5 | 10 |
| `APP._stillWindowPull` | `viewer/gi_still.js:1093` | 1 | 2 |
| `APP._stillZoneEye` | `viewer/sourced_light.js:1418` | 1 | 2 |
| `APP._stopSpot` | `viewer/whats_here.js:85` *(as `A.`)* | 1 | 2 |
| `APP._stopWorkRelease` | `viewer/whats_here.js:69` *(as `A.`)* | 1 | 1 |
| `APP._stopWorkShow` | `viewer/whats_here.js:70` *(as `A.`)* | 1 | 1 |
| `APP._storeyCutCeilY` | `viewer/cpe_storey_reveal.js:2263` *(as `A.`)* | 2 | 5 |
| `APP._storeyOrdinalKeys` | `viewer/tools.js:783` *(as `A.`)* | 1 | 4 |
| `APP._storeyRevealArmed` | `viewer/cpe_storey_reveal.js:2321` *(as `A.`)* | 5 | 6 |
| `APP._storeyVisible` | `viewer/panels.js:1019` *(as `A.`)* | 1 | 19 |
| `APP._streamBudgetLog` | `viewer/streaming.js:2941` *(as `A.`)* | 1 | 2 |
| `APP._streamBudgetMs` | `viewer/streaming.js:2931` *(as `A.`)* | 1 | 2 |
| `APP._streamBudgetRecord` | `viewer/streaming.js:2936` *(as `A.`)* | 1 | 2 |
| `APP._streamPaused` | `viewer/streaming.js:2726` *(as `A.`)* | 2 | 5 |
| `APP._streamStep` | `viewer/streaming.js:2529` *(as `A.`)* | 1 | 4 |
| `APP._streaming` | — *phantom* | 0 | 1 |
| `APP._structuralRulesCache` | — *phantom* | 0 | 2 |
| `APP._structuralRulesSource` | — *phantom* | 0 | 1 |
| `APP._sunArcElevationDeg` | `viewer/fx_sun_shadow.js:117` *(as `A.`)* | 3 | 8 |
| `APP._sunArcFillPin` | `viewer/fx_sun_shadow.js:227` *(as `A.`)* | 2 | 8 |
| `APP._sunArcStep` | `viewer/fx_sun_shadow.js:134` *(as `A.`)* | 1 | 13 |
| `APP._sunClockWarned` | `viewer/maxq_capture_stitch.js:402` *(as `A.`)* | 1 | 2 |
| `APP._sunCompassAtWarned` | `viewer/maxq_start.js:1494` *(as `A.`)* | 1 | 2 |
| `APP._sunCompassDrawWarned` | `viewer/maxq_capture_stitch.js:414` *(as `A.`)* | 1 | 2 |
| `APP._sunCompassOn` | `viewer/maxq_start.js:996` *(as `A.`)* | 4 | 16 |
| `APP._sunCompassTally` | `viewer/cpe_sun_compass.js:217` *(as `A.`)* | 4 | 7 |
| `APP._sunCycleActive` | — *phantom* | 0 | 1 |
| `APP._sunShadowRestoreEnabled` | `viewer/fx_still_refine.js:434` *(as `A.`)* | 2 | 5 |
| `APP._sunglassBackups` | `viewer/tools.js:697` *(as `A.`)* | 3 | 16 |
| `APP._sunglassNav` | `viewer/panels.js:999` *(as `A.`)* | 1 | 3 |
| `APP._surfBuildRoof` | `viewer/streaming.js:1010` *(as `A.`)* | 1 | 2 |
| `APP._surfRoofGuids` | `viewer/streaming.js:1009` *(as `A.`)* | 3 | 8 |
| `APP._surfRowFor` | `viewer/streaming.js:1082` *(as `A.`)* | 1 | 8 |
| `APP._surfRowOf` | `viewer/streaming.js:1062` *(as `A.`)* | 1 | 2 |
| `APP._surfRules` | `viewer/streaming.js:985` *(as `A.`)* | 2 | 13 |
| `APP._surfSubstance` | `viewer/streaming.js:990` *(as `A.`)* | 1 | 5 |
| `APP._surfTally` | `viewer/streaming.js:1098` *(as `A.`)* | 1 | 3 |
| `APP._surfTallyData` | `viewer/streaming.js:1081` *(as `A.`)* | 2 | 4 |
| `APP._swCacheVersion` | — *phantom* | 0 | 1 |
| `APP._swVersion` | `viewer/fx_photo_staging.js:544` *(as `A.`)* | 2 | 5 |
| `APP._szPrewarmed` | `viewer/speed_zones.js:561` *(as `A.`)* | 1 | 2 |
| `APP._taaPass` | `viewer/fx_composer.js:200` *(as `A.`)* | 1 | 46 |
| `APP._tagLitPool` | `viewer/tag_lit.js:48` *(as `A.`)* | 1 | 2 |
| `APP._talkAutoQueued` | `viewer/main.js:1407` | 1 | 2 |
| `APP._taskArrivalState` | `viewer/task_mission.js:200` *(as `A.`)* | 4 | 6 |
| `APP._tasks` | `viewer/task_mission.js:202` *(as `A.`)* | 3 | 11 |
| `APP._teardownStillRefine` | — *phantom* | 0 | 2 |
| `APP._tmComposeSnapshot` | `viewer/share.js:370` *(as `A.`)* | 1 | 2 |
| `APP._tmIsVisible` | `viewer/fx_props_staffage.js:1991` *(as `A.`)* | 2 | 10 |
| `APP._tmOn` | `viewer/tm_lifecycle_api.js:567` *(as `app.`)* | 2 | 18 |
| `APP._tmOverlayRegister` | `viewer/fx_props_staffage.js:1992` *(as `A.`)* | 1 | 4 |
| `APP._tmSnapshotCaption` | `viewer/share.js:358` *(as `A.`)* | 1 | 2 |
| `APP._tmState` | — *phantom* | 0 | 3 |
| `APP._tmUnmergeTried` | `viewer/tm_lifecycle_api.js:308` *(as `app.`)* | 1 | 2 |
| `APP._toggleClashStatus` | `viewer/measure.js:1015` *(as `A.`)* | 1 | 3 |
| `APP._toolbarNav` | `viewer/panels.js:968` *(as `A.`)* | 1 | 3 |
| `APP._tourCacheBust` | `viewer/tour.js:274` *(as `A.`)* | 1 | 7 |
| `APP._tourCachedRoute` | `viewer/tour.js:91` *(as `A.`)* | 3 | 8 |
| `APP._tourPaused` | `viewer/tour.js:363` *(as `A.`)* | 4 | 17 |
| `APP._tourPrepare` | `viewer/tour.js:1548` *(as `A.`)* | 1 | 2 |
| `APP._tourStarts` | `viewer/tour.js:1553` *(as `A.`)* | 1 | 27 |
| `APP._tourStoreyZ` | `viewer/tour.js:457` *(as `A.`)* | 1 | 3 |
| `APP._tourT` | `viewer/tour.js:1565` *(as `A.`)* | 4 | 21 |
| `APP._tourTotal` | `viewer/tour.js:1564` *(as `A.`)* | 1 | 27 |
| `APP._triActiveFor` | `viewer/streaming.js:974` *(as `A.`)* | 1 | 3 |
| `APP._triBigOnly` | `viewer/streaming.js:973` *(as `A.`)* | 1 | 5 |
| `APP._triNormalOff` | `witness/witness_triplanar_normal.js:47` | 1 | 2 |
| `APP._triResolve` | `viewer/streaming.js:1314` *(as `A.`)* | 1 | 6 |
| `APP._triSrcTally` | `viewer/streaming.js:1423` *(as `A.`)* | 1 | 3 |
| `APP._triplanarLoader` | `viewer/streaming.js:2180` *(as `A.`)* | 1 | 3 |
| `APP._triplanarMaterials` | `viewer/streaming.js:2362` *(as `A.`)* | 1 | 10 |
| `APP._triplanarTexCache` | `viewer/streaming.js:2179` *(as `A.`)* | 1 | 5 |
| `APP._updateCamLight` | `viewer/fx_composer.js:454` *(as `A.`)* | 1 | 3 |
| `APP._updateCamTorch` | `viewer/fx_composer.js:466` *(as `A.`)* | 1 | 4 |
| `APP._updateClashLOD` | `viewer/measure.js:1849` *(as `A.`)* | 1 | 3 |
| `APP._updateFacadeFacing` | — *phantom* | 0 | 2 |
| `APP._updateFogDensity` | `viewer/scene.js:147` *(as `A.`)* | 1 | 9 |
| `APP._upsertTaskRow` | `viewer/mission_processor.js:488` *(as `A.`)* | 1 | 2 |
| `APP._useDlodPath` | `viewer/streaming.js:19` *(as `A.`)* | 3 | 7 |
| `APP._useRangeStream` | — *phantom* | 0 | 6 |
| `APP._vaultDialog` | `viewer/rvt_open.js:52` *(as `A.`)* | 1 | 3 |
| `APP._vaultGateIfc` | `viewer/rvt_open.js:95` *(as `A.`)* | 1 | 3 |
| `APP._vaultHello` | `viewer/rvt_open.js:44` *(as `A.`)* | 1 | 3 |
| `APP._verifyTaskRow` | `viewer/mission_processor.js:501` *(as `A.`)* | 1 | 2 |
| `APP._visibilityGen` | `viewer/panels.js:1046` *(as `A.`)* | 3 | 7 |
| `APP._voToErp` | `viewer/diff.js:391` *(as `A.`)* | 1 | 2 |
| `APP._w2dLastOffer` | `viewer/wing_2d.js:36` *(as `A.`)* | 1 | 2 |
| `APP._w2dStoreys` | `viewer/wing_2d.js:32` *(as `A.`)* | 1 | 4 |
| `APP._w34calls` | `viewer/tests/witness_task_mission.js:385` | 1 | 3 |
| `APP._walkAlphaOffset` | `viewer/walk.js:154` *(as `A.`)* | 2 | 6 |
| `APP._walkBaselineAlpha` | `viewer/walk.js:78` *(as `A.`)* | 4 | 7 |
| `APP._walkCleanupScreen` | `viewer/walk.js:222` *(as `A.`)* | 2 | 4 |
| `APP._walkDeviceEvent` | `viewer/walk.js:157` *(as `A.`)* | 2 | 7 |
| `APP._walkFirstUpdate` | `viewer/walk.js:155` *(as `A.`)* | 1 | 1 |
| `APP._walkLastFix` | `viewer/walk.js:324` *(as `A.`)* | 1 | 5 |
| `APP._walkMode` | — *phantom* | 0 | 1 |
| `APP._walkOrientListener` | `viewer/walk.js:164` *(as `A.`)* | 2 | 7 |
| `APP._walkQBaseline` | `viewer/walk.js:147` *(as `A.`)* | 1 | 1 |
| `APP._walkQDoor` | `viewer/walk.js:77` *(as `A.`)* | 2 | 8 |
| `APP._walkRecalCount` | `viewer/walk.js:80` *(as `A.`)* | 1 | 3 |
| `APP._walkScreenOrientation` | `viewer/walk.js:156` *(as `A.`)* | 2 | 6 |
| `APP._walkSiteRef` | `viewer/walk.js:530` *(as `A.`)* | 2 | 4 |
| `APP._walkSmoothedAlpha` | `viewer/walk.js:158` *(as `A.`)* | 1 | 1 |
| `APP._walkThere` | `viewer/go_there.js:485` *(as `A.`)* | 2 | 57 |
| `APP._walkThereArrived` | — *phantom* | 0 | 2 |
| `APP._walkThereStep` | — *phantom* | 0 | 2 |
| `APP._walkTrace` | `viewer/walk.js:563` *(as `A.`)* | 1 | 1 |
| `APP._walkUnlocked` | `viewer/walk.js:78` *(as `A.`)* | 5 | 7 |
| `APP._walkXrayAuto` | `viewer/walk.js:126` *(as `A.`)* | 3 | 5 |
| `APP._walkXrayUserChanged` | `viewer/tools.js:455` *(as `A.`)* | 2 | 4 |
| `APP._webglContextLost` | `viewer/scene.js:499` *(as `A.`)* | 2 | 3 |
| `APP._whGate` | `viewer/panels.js:2848` *(as `A.`)* | 1 | 13 |
| `APP._whenClashIndexReady` | `viewer/measure.js:71` *(as `A.`)* | 1 | 9 |
| `APP._whiteBg` | `viewer/tools.js:1206` *(as `A.`)* | 2 | 11 |
| `APP._winCtx` | `erp/idempiere.html:6242` | 1 | 1 |
| `APP._windBuckets` | `viewer/streaming.js:1652` *(as `A.`)* | 1 | 4 |
| `APP._windFlip` | `viewer/still_fault.js:186` | 1 | 2 |
| `APP._windFlipAny` | `viewer/streaming.js:1652` *(as `A.`)* | 1 | 4 |
| `APP._windStat` | `viewer/scene.js:2490` *(as `A.`)* | 1 | 8 |
| `APP._windTable` | `viewer/scene.js:2450` *(as `A.`)* | 2 | 5 |
| `APP._windTableGet` | `viewer/scene.js:2449` *(as `A.`)* | 1 | 11 |
| `APP._wing2d` | `viewer/wing_2d.js:327` *(as `A.`)* | 1 | 8 |
| `APP._wireListKeyNav` | `viewer/panels.js:962` *(as `A.`)* | 1 | 3 |
| `APP._wizardLoaded` | `viewer/main.js:307` | 3 | 3 |
| `APP._wizardPromise` | `viewer/main.js:310` | 1 | 4 |
| `APP._wlog` | `viewer/picking.js:88` *(as `A.`)* | 1 | 3 |
| `APP._worldBoxDlodRestored` | `viewer/lp_geom_pick.js:86` *(as `A.`)* | 1 | 2 |
| `APP._xlsxRequested` | `viewer/excel.js:13` *(as `A.`)* | 1 | 2 |
| `APP.a` | — *phantom* | 0 | 2 |
| `APP.activeBuilding` | `viewer/city.js:793` *(as `A.`)* | 9 | 452 |
| `APP.activeBuildingTotal` | `viewer/city.js:794` *(as `A.`)* | 9 | 20 |
| `APP.activeGuidFilter` | `viewer/panels.js:1163` *(as `A.`)* | 1 | 30 |
| `APP.activeStoreyFilter` | `viewer/main.js:1293` | 4 | 30 |
| `APP.actor` | `erp/idempiere.html:1667` | 4 | 68 |
| `APP.addClashReplyFile` | `viewer/clash_reply.js:114` *(as `A.`)* | 1 | 2 |
| `APP.addQRBorder` | `viewer/helpers.js:412` *(as `A.`)* | 1 | 2 |
| `APP.added` | — *phantom* | 0 | 4 |
| `APP.advanceNavStep` | `viewer/navigate_engine.js:266` *(as `A.`)* | 1 | 6 |
| `APP.advanceWalkStep` | `viewer/walk.js:565` *(as `A.`)* | 1 | 13 |
| `APP.allBuildingCards` | `viewer/panels.js:1216` *(as `A.`)* | 2 | 5 |
| `APP.allRoomVolumes` | `viewer/nf_room.js:554` *(as `A.`)* | 3 | 16 |
| `APP.ambient` | `viewer/scene.js:214` *(as `A.`)* | 1 | 52 |
| `APP.anchorInput` | `viewer/anchor_read.js:90` *(as `A.`)* | 2 | 21 |
| `APP.applicable` | — *phantom* | 0 | 2 |
| `APP.applyDefaultGroundTexture` | `viewer/tools.js:361` *(as `A.`)* | 1 | 1 |
| `APP.applyDiffOverlay` | `viewer/diff.js:56` *(as `A.`)* | 1 | 4 |
| `APP.applyFindScope` | `viewer/nf_panel_search.js:1002` *(as `A.`)* | 1 | 16 |
| `APP.applyMissionPickup` | `viewer/mission_processor.js:362` *(as `A.`)* | 1 | 3 |
| `APP.applyMissionReport` | `viewer/mission_processor.js:414` *(as `A.`)* | 1 | 3 |
| `APP.applyPickReport` | `viewer/mission_processor.js:643` *(as `A.`)* | 1 | 6 |
| `APP.applySectionAxis` | `viewer/tools.js:549` *(as `A.`)* | 1 | 3 |
| `APP.area` | — *phantom* | 0 | 1 |
| `APP.askAnswers` | — *phantom* | 0 | 7 |
| `APP.askBuildWorkbook` | — *phantom* | 0 | 2 |
| `APP.askInput` | — *phantom* | 0 | 2 |
| `APP.askIsActive` | — *phantom* | 0 | 9 |
| `APP.askRun` | — *phantom* | 0 | 8 |
| `APP.askSuggest` | — *phantom* | 0 | 7 |
| `APP.astar` | `viewer/navigate_grid.js:532` *(as `A.`)* | 1 | 2 |
| `APP.ax` | — *phantom* | 0 | 3 |
| `APP.b` | — *phantom* | 0 | 2 |
| `APP.bcfRestoreIssue` | `viewer/bcf_import.js:122` *(as `A.`)* | 1 | 2 |
| `APP.bearingDirectionThree` | `viewer/sun_path.js:207` *(as `A.`)* | 1 | 6 |
| `APP.bigStatsAt` | `viewer/cpe_resource_panel.js:744` *(as `A.`)* | 1 | 3 |
| `APP.bigStatsAtSpan` | `viewer/cpe_resource_panel.js:732` *(as `A.`)* | 1 | 3 |
| `APP.bigStatsBoxRect` | `viewer/cpe_resource_panel.js:895` *(as `A.`)* | 1 | 3 |
| `APP.bigStatsBuild` | `viewer/cpe_resource_panel.js:478` *(as `A.`)* | 1 | 10 |
| `APP.bigStatsCompositeOntoCanvas` | `viewer/cpe_resource_panel.js:899` *(as `A.`)* | 1 | 6 |
| `APP.bigStatsLastBox` | `viewer/cpe_resource_panel.js:900` *(as `A.`)* | 3 | 8 |
| `APP.bind` | — *phantom* | 0 | 3 |
| `APP.blobToGeometry` | `viewer/scene.js:2457` *(as `A.`)* | 1 | 11 |
| `APP.budget` | — *phantom* | 0 | 4 |
| `APP.buildDoorPath` | `viewer/tour.js:2375` *(as `A.`)* | 1 | 2 |
| `APP.buildGrid` | `viewer/navigate_grid.js:529` *(as `A.`)* | 1 | 2 |
| `APP.buildHqBundle` | `viewer/issues.js:322` *(as `A.`)* | 3 | 7 |
| `APP.buildPath` | `viewer/navigate_path.js:191` *(as `A.`)* | 1 | 3 |
| `APP.buildPointPath` | `viewer/tour.js:2283` *(as `A.`)* | 1 | 3 |
| `APP.buildRouteTemplate` | `viewer/navigate_grid.js:536` *(as `A.`)* | 1 | 4 |
| `APP.buildRuleDeepLink` | `viewer/rule_checklist.js:688` *(as `A.`)* | 1 | 3 |
| `APP.buildShareUrl` | `viewer/share.js:211` *(as `A.`)* | 1 | 5 |
| `APP.buildSingleStoreyPath` | `viewer/navigate_path.js:192` *(as `A.`)* | 1 | 1 |
| `APP.buildSpacePath` | `viewer/tour.js:2370` *(as `A.`)* | 1 | 2 |
| `APP.buildTour` | `viewer/tour.js:948` *(as `A.`)* | 1 | 2 |
| `APP.buildWalkGraphPath` | `viewer/tour.js:2164` *(as `A.`)* | 1 | 2 |
| `APP.buildingCentres` | `viewer/scene.js:476` *(as `A.`)* | 1 | 104 |
| `APP.buildingMeasureCard` | `viewer/cpe_resource_panel.js:700` *(as `A.`)* | 1 | 2 |
| `APP.buildingMeasureCards` | `viewer/cpe_resource_panel.js:634` *(as `A.`)* | 1 | 3 |
| `APP.buildingName` | — *phantom* | 0 | 4 |
| `APP.buildingsRendered` | `viewer/scene.js:485` *(as `A.`)* | 1 | 143 |
| `APP.buildupCursorAt` | `viewer/maxq_start.js:2713` | 1 | 31 |
| `APP.buildupPacingReset` | `viewer/maxq_start.js:2718` | 1 | 19 |
| `APP.buildupTAt` | `viewer/maxq_start.js:2716` | 1 | 27 |
| `APP.buildupTopoutU` | `viewer/maxq_start.js:2717` | 1 | 9 |
| `APP.bytes` | — *phantom* | 0 | 1 |
| `APP.cacheHas` | `viewer/scene.js:1853` *(as `A.`)* | 1 | 2 |
| `APP.cacheStoreyLevels` | `viewer/walk.js:301` *(as `A.`)* | 1 | 31 |
| `APP.cachedFetch` | `viewer/scene.js:1859` *(as `A.`)* | 1 | 40 |
| `APP.camMove` | `viewer/scene.js:2607` *(as `A.`)* | 1 | 1 |
| `APP.camMoveStop` | `viewer/scene.js:2600` *(as `A.`)* | 1 | 10 |
| `APP.camMoving` | `viewer/scene.js:2599` *(as `A.`)* | 1 | 7 |
| `APP.camera` | `viewer/grid_views.js:83` *(as `A.`)* | 4 | 1377 |
| `APP.cancelMaxQualityOrbit` | `viewer/maxq_start.js:2708` | 1 | 4 |
| `APP.cancelWalkAnchor` | `viewer/walk.js:62` *(as `A.`)* | 1 | 2 |
| `APP.canvas` | `viewer/scene.js:10` *(as `A.`)* | 1 | 83 |
| `APP.caps` | `viewer/config.js:24` *(as `A.`)* | 1 | 4 |
| `APP.chainage` | `viewer/chainage_grid.js:519` *(as `A.`)* | 1 | 35 |
| `APP.checkUpdate` | `viewer/scene.js:3601` *(as `A.`)* | 1 | 1 |
| `APP.cinemaBandFlow` | `viewer/fx_cpe_reveal_bands.js:737` *(as `A.`)* | 1 | 10 |
| `APP.cinemaBandWaypoints` | `viewer/fx_cpe_reveal_bands.js:664` *(as `A.`)* | 1 | 2 |
| `APP.cinemaFan` | `viewer/fx_cinema_orbit.js:310` *(as `A.`)* | 1 | 5 |
| `APP.cinemaHoseApply` | `viewer/fx_cpe_reveal_bands.js:791` *(as `A.`)* | 1 | 6 |
| `APP.cinemaHoseReanchor` | `viewer/fx_cpe_reveal_bands.js:820` *(as `A.`)* | 1 | 2 |
| `APP.cinemaLookDist` | `viewer/fx_cinema_orbit.js:330` *(as `A.`)* | 1 | 4 |
| `APP.cinemaPathEditor` | `viewer/cinema_path_editor.js:4224` | 1 | 156 |
| `APP.cinemaPathPlan` | `viewer/fx_cinema_orbit.js:264` *(as `A.`)* | 1 | 224 |
| `APP.cinemaPathPlanDerived` | `viewer/fx_cinema_orbit.js:305` *(as `A.`)* | 1 | 2 |
| `APP.cinemaPrefixInvalidate` | `viewer/fx_cinema_orbit.js:190` *(as `A.`)* | 1 | 3 |
| `APP.cinemaRoundCorners` | `viewer/fx_cpe_reveal_bands.js:217` *(as `A.`)* | 1 | 3 |
| `APP.cinemaSeedBands` | `viewer/fx_cpe_reveal_bands.js:916` *(as `A.`)* | 1 | 13 |
| `APP.cinemaSeedStick` | `viewer/fx_cpe_reveal_bands.js:935` *(as `A.`)* | 1 | 3 |
| `APP.cityArchetypes` | `viewer/city.js:10` *(as `A.`)* | 1 | 5 |
| `APP.cityBuildingDbs` | `viewer/city.js:11` *(as `A.`)* | 3 | 16 |
| `APP.cityClear` | `viewer/city.js:811` *(as `A.`)* | 1 | 1 |
| `APP.cityDb` | `viewer/city.js:8` *(as `A.`)* | 2 | 13 |
| `APP.cityLoadBuilding` | `viewer/city.js:646` *(as `A.`)* | 1 | 3 |
| `APP.citySQL` | `viewer/city.js:9` *(as `A.`)* | 2 | 9 |
| `APP.civilCastZ` | `viewer/civil_sections.js:128` *(as `A.`)* | 1 | 3 |
| `APP.civilChainLabel` | `viewer/chainage_grid.js:498` *(as `A.`)* | 1 | 11 |
| `APP.civilChainRange` | `viewer/chainage_grid.js:502` *(as `A.`)* | 1 | 10 |
| `APP.civilChainReal` | `viewer/chainage_grid.js:506` *(as `A.`)* | 1 | 13 |
| `APP.civilChainageAt` | `viewer/cpe_road_panels.js:294` *(as `A.`)* | 1 | 5 |
| `APP.civilCrossOutput` | `viewer/civil_sections.js:273` *(as `A.`)* | 1 | 9 |
| `APP.civilCrossPDF` | `viewer/civil_sections.js:345` *(as `A.`)* | 1 | 2 |
| `APP.civilCrossPNG` | `viewer/civil_sections.js:326` *(as `A.`)* | 1 | 4 |
| `APP.civilCrossSection` | `viewer/civil_sections.js:158` *(as `A.`)* | 1 | 4 |
| `APP.civilCrossSectionOff` | `viewer/civil_sections.js:175` *(as `A.`)* | 1 | 3 |
| `APP.civilCrossSegments` | `viewer/civil_sections.js:240` *(as `A.`)* | 1 | 2 |
| `APP.civilCrossSheetHTML` | `viewer/civil_sections.js:337` *(as `A.`)* | 1 | 3 |
| `APP.civilDriveRoute` | `viewer/fx_cinema_orbit.js:263` *(as `A.`)* | 1 | 19 |
| `APP.civilElementBoxes` | `viewer/civil_sections.js:185` *(as `A.`)* | 1 | 2 |
| `APP.civilGotoChainage` | `viewer/civil_sections.js:351` *(as `A.`)* | 1 | 10 |
| `APP.civilLensPNG` | `viewer/civil_sections.js:536` *(as `A.`)* | 1 | 3 |
| `APP.civilLongSection` | `viewer/civil_sections.js:134` *(as `A.`)* | 1 | 5 |
| `APP.civilProfile` | `viewer/civil_sections.js:422` *(as `A.`)* | 1 | 14 |
| `APP.civilProfilePDF` | `viewer/civil_sections.js:575` *(as `A.`)* | 1 | 2 |
| `APP.civilProfilePrepare` | `viewer/civil_sections.js:387` *(as `A.`)* | 1 | 13 |
| `APP.civilProfilePrepareNow` | `viewer/civil_sections.js:394` *(as `A.`)* | 1 | 2 |
| `APP.civilProfileSheetsHTML` | `viewer/civil_sections.js:547` *(as `A.`)* | 1 | 2 |
| `APP.civilRouteAt` | `viewer/civil_sections.js:39` *(as `A.`)* | 1 | 31 |
| `APP.civilRoutePath` | `viewer/tour.js:833` *(as `A.`)* | 1 | 8 |
| `APP.civilSectionCut` | `viewer/civil_sections.js:204` *(as `A.`)* | 1 | 6 |
| `APP.clashClassify` | `viewer/clash_versions.js:54` *(as `A.`)* | 1 | 3 |
| `APP.clashDiffBcf` | `viewer/clash_versions.js:86` *(as `A.`)* | 1 | 3 |
| `APP.clashFilm` | `viewer/clash_film.js:95` *(as `A.`)* | 1 | 121 |
| `APP.clashLabels` | `viewer/clash_labels.js:119` *(as `A.`)* | 1 | 53 |
| `APP.clashLabelsCompositeOntoCanvas` | `viewer/clash_labels.js:326` *(as `A.`)* | 1 | 8 |
| `APP.clashModelId` | `viewer/clash_versions.js:18` *(as `A.`)* | 1 | 3 |
| `APP.clashNarrow` | `viewer/clash_narrow.js:449` *(as `A.`)* | 1 | 54 |
| `APP.clashOpenRequest` | `viewer/clash_open_request.js:108` *(as `A.`)* | 1 | 5 |
| `APP.clashRequestOn` | `viewer/config.js:32` *(as `A.`)* | 1 | 16 |
| `APP.clashRunAll` | `viewer/clash_versions.js:30` *(as `A.`)* | 1 | 2 |
| `APP.clashVersionId` | `viewer/clash_versions.js:22` *(as `A.`)* | 1 | 3 |
| `APP.clashVersionOnOpen` | `viewer/clash_versions.js:78` *(as `A.`)* | 1 | 2 |
| `APP.clashVersionRerun` | `viewer/clash_versions.js:62` *(as `A.`)* | 1 | 6 |
| `APP.clearAllIssues` | `viewer/issues.js:292` *(as `A.`)* | 1 | 2 |
| `APP.clearCinemaPath` | `viewer/fx_cinema_orbit.js:142` *(as `A.`)* | 1 | 1 |
| `APP.clearFocusElement` | `viewer/nf_panel_search.js:971` *(as `A.`)* | 1 | 16 |
| `APP.clearHighlight` | `viewer/nf_panel_search.js:866` *(as `A.`)* | 1 | 1 |
| `APP.clearIfcFrame` | `viewer/ifc_export_shared.js:142` *(as `A.`)* | 1 | 3 |
| `APP.clearMeasures` | `viewer/measure.js:1152` *(as `A.`)* | 1 | 5 |
| `APP.clearRouteCache` | `viewer/navigate_grid.js:252` *(as `A.`)* | 1 | 3 |
| `APP.clearRoutePoints` | `viewer/route_line.js:22` *(as `A.`)* | 1 | 9 |
| `APP.clearStreamed` | `viewer/streaming.js:4818` *(as `A.`)* | 1 | 6 |
| `APP.clientId` | `erp/idempiere.html:1668` | 2 | 73 |
| `APP.clientName` | — *phantom* | 0 | 2 |
| `APP.closeFindPanel` | `viewer/nf_panel_search.js:159` *(as `A.`)* | 2 | 12 |
| `APP.closeGoThereRoute` | `viewer/go_there.js:544` *(as `A.`)* | 1 | 15 |
| `APP.closeNlTalk` | `viewer/nlp.js:1053` *(as `A.`)* | 1 | 1 |
| `APP.closeSiteCamera` | `viewer/sitecam.js:179` *(as `A.`)* | 1 | 13 |
| `APP.closeSitePreview` | `viewer/sitecam.js:450` *(as `A.`)* | 1 | 10 |
| `APP.closeSunglass` | — *phantom* | 0 | 1 |
| `APP.collectMeshes` | `viewer/helpers.js:20` *(as `A.`)* | 1 | 155 |
| `APP.column` | — *phantom* | 0 | 1 |
| `APP.composeGhostsFromAggregates` | `viewer/scene.js:2356` *(as `A.`)* | 1 | 5 |
| `APP.computeDiff` | `viewer/diff.js:18` *(as `A.`)* | 1 | 4 |
| `APP.computePathLength` | `viewer/tour.js:2380` *(as `A.`)* | 1 | 2 |
| `APP.constructionNeed` | `viewer/mission_processor.js:698` *(as `A.`)* | 1 | 2 |
| `APP.contributeBuilding` | — *phantom* | 0 | 2 |
| `APP.controls` | `viewer/scene.js:188` *(as `A.`)* | 2 | 728 |
| `APP.convertSql` | — *phantom* | 0 | 2 |
| `APP.costBasis` | `viewer/nf_highlight_cost.js:502` *(as `A.`)* | 2 | 6 |
| `APP.costOdometerAt` | `viewer/cpe_resource_panel.js:169` *(as `A.`)* | 1 | 2 |
| `APP.costOdometerTick` | `viewer/cpe_resource_panel.js:205` *(as `A.`)* | 1 | 3 |
| `APP.costText` | `viewer/nf_highlight_cost.js:507` *(as `A.`)* | 1 | 3 |
| `APP.counts` | — *phantom* | 0 | 4 |
| `APP.cpeArchFadeApplyVisual` | `viewer/fx_cpe_reveal_bands.js:523` *(as `A.`)* | 1 | 7 |
| `APP.cpePanelPlate` | `viewer/cpe_resource_panel.js:826` *(as `A.`)* | 1 | 4 |
| `APP.cpeRevealApplyVisual` | `viewer/fx_cpe_reveal_bands.js:549` *(as `A.`)* | 1 | 9 |
| `APP.cpeRevealCaptionAt` | `viewer/fx_cpe_reveal_bands.js:458` *(as `A.`)* | 1 | 8 |
| `APP.cpeRevealDiscLabel` | `viewer/fx_cpe_reveal_bands.js:421` *(as `A.`)* | 1 | 14 |
| `APP.cpeRevealDiscQtyCost` | `viewer/fx_cpe_reveal_bands.js:434` *(as `A.`)* | 1 | 6 |
| `APP.cpeRevealDiscsPresent` | `viewer/fx_cpe_reveal_bands.js:285` *(as `A.`)* | 1 | 7 |
| `APP.cpeRevealInDrive` | `viewer/fx_cpe_reveal_bands.js:280` *(as `A.`)* | 1 | 1 |
| `APP.cpeRevealLightsOffAt` | `viewer/fx_cpe_reveal_bands.js:496` *(as `A.`)* | 1 | 3 |
| `APP.cpeRevealShellDiscs` | `viewer/fx_cpe_reveal_bands.js:281` *(as `A.`)* | 1 | 7 |
| `APP.cpeRevealVisualAt` | `viewer/fx_cpe_reveal_bands.js:360` *(as `A.`)* | 1 | 13 |
| `APP.createPanel` | `viewer/panels.js:223` *(as `A.`)* | 1 | 10 |
| `APP.createSnag` | `viewer/helpers.js:515` *(as `A.`)* | 1 | 3 |
| `APP.ctx` | — *phantom* | 0 | 1 |
| `APP.currentBuilding` | — *phantom* | 0 | 9 |
| `APP.cycleRoleFilter` | `viewer/panels.js:1122` *(as `A.`)* | 1 | 3 |
| `APP.cycleWalkSpeed` | `viewer/tour.js:1237` *(as `A.`)* | 1 | 2 |
| `APP.cycleXrayBboxMode` | `viewer/tools.js:454` *(as `A.`)* | 1 | 5 |
| `APP.dayCounterAt` | `viewer/cpe_day_counter.js:32` *(as `A.`)* | 1 | 21 |
| `APP.dayCounterBoxSize` | `viewer/cpe_day_counter.js:57` *(as `A.`)* | 1 | 6 |
| `APP.dayCounterCompositeOntoCanvas` | `viewer/cpe_day_counter.js:77` *(as `A.`)* | 1 | 13 |
| `APP.dayCounterLastBox` | `viewer/cpe_day_counter.js:109` *(as `A.`)* | 2 | 4 |
| `APP.dayCounterLiveStart` | `viewer/cpe_day_counter.js:147` *(as `A.`)* | 1 | 1 |
| `APP.dayCounterLiveStop` | `viewer/cpe_day_counter.js:171` *(as `A.`)* | 1 | 1 |
| `APP.dayCounterLiveTick` | `viewer/cpe_day_counter.js:156` *(as `A.`)* | 1 | 1 |
| `APP.db` | `viewer/city.js:717` *(as `A.`)* | 14 | 1014 |
| `APP.dbQuery` | `viewer/helpers.js:116` *(as `A.`)* | 2 | 817 |
| `APP.dbQueryFirst` | `viewer/helpers.js:130` *(as `A.`)* | 1 | 10 |
| `APP.deleteImported` | `viewer/import.js:599` *(as `A.`)* | 1 | 4 |
| `APP.describeClashPlace` | `viewer/go_there.js:445` *(as `A.`)* | 1 | 8 |
| `APP.diffDb` | `viewer/main.js:1150` | 1 | 18 |
| `APP.diffResult` | `viewer/diff.js:47` *(as `A.`)* | 1 | 32 |
| `APP.discCounts` | `viewer/scene.js:477` *(as `A.`)* | 3 | 12 |
| `APP.dlodDemoteAll` | `viewer/dlod.js:140` *(as `A.`)* | 1 | 1 |
| `APP.dlodDisable` | `viewer/dlod.js:133` *(as `A.`)* | 1 | 13 |
| `APP.dlodEnable` | `viewer/dlod.js:99` *(as `A.`)* | 1 | 16 |
| `APP.dlodTick` | `viewer/dlod.js:145` *(as `A.`)* | 1 | 26 |
| `APP.doorRealXY` | `viewer/streaming.js:3131` *(as `A.`)* | 1 | 7 |
| `APP.doorRealXYReady` | `viewer/streaming.js:3141` *(as `A.`)* | 1 | 5 |
| `APP.downloadSitePhoto` | `viewer/sitecam.js:542` *(as `A.`)* | 3 | 7 |
| `APP.draftConstructionProject` | `viewer/mission_processor.js:707` *(as `A.`)* | 1 | 1 |
| `APP.draftPickMovement` | `viewer/mission_processor.js:554` *(as `A.`)* | 1 | 2 |
| `APP.drawBuildingBoxes` | `viewer/streaming.js:23` *(as `A.`)* | 1 | 4 |
| `APP.drawRoutePoints` | `viewer/route_line.js:35` *(as `A.`)* | 2 | 11 |
| `APP.drawnOnlyView` | `viewer/cpe_drawn_services.js:87` *(as `A.`)* | 1 | 2 |
| `APP.drawnServicesApply` | `viewer/cpe_drawn_services.js:73` *(as `A.`)* | 1 | 1 |
| `APP.drawnServicesEnable` | `viewer/maxq_start.js:2740` | 1 | 8 |
| `APP.drawnServicesFrame` | `viewer/cpe_drawn_services.js:107` *(as `A.`)* | 1 | 6 |
| `APP.drawnServicesStats` | `viewer/cpe_drawn_services.js:84` *(as `A.`)* | 1 | 1 |
| `APP.earthworksPanelOpen` | `viewer/earthworks_overlay.js:183` *(as `A.`)* | 1 | 4 |
| `APP.earthworksVolume` | `viewer/cpe_road_panels.js:18` *(as `A.`)* | 1 | 7 |
| `APP.earthworksVolumeLine` | `viewer/cpe_road_panels.js:26` *(as `A.`)* | 1 | 4 |
| `APP.ensureHdriEnvMapReady` | `viewer/fx_cinema_orbit.js:338` *(as `A.`)* | 1 | 3 |
| `APP.ensureLibDb` | `viewer/streaming.js:3106` *(as `A.`)* | 1 | 20 |
| `APP.ensureRooms` | `viewer/nf_tree_lens.js:444` *(as `A.`)* | 1 | 93 |
| `APP.erpQuery` | `viewer/hba_lens.js:349` *(as `A.`)* | 1 | 3 |
| `APP.error` | — *phantom* | 0 | 1 |
| `APP.errs` | — *phantom* | 0 | 6 |
| `APP.escapeRouteApplyVisual` | `viewer/cpe_escape_route.js:1409` *(as `A.`)* | 1 | 10 |
| `APP.escapeRouteBreach` | `viewer/cpe_escape_route.js:693` *(as `A.`)* | 1 | 5 |
| `APP.escapeRouteBuild` | `viewer/cpe_escape_route.js:460` *(as `A.`)* | 1 | 5 |
| `APP.escapeRouteCaptionAt` | `viewer/cpe_escape_route.js:995` *(as `A.`)* | 1 | 3 |
| `APP.escapeRouteCommonPathLimit` | `viewer/cpe_escape_route.js:685` *(as `A.`)* | 1 | 3 |
| `APP.escapeRouteCompositeOntoCanvas` | `viewer/cpe_escape_route.js:1235` *(as `A.`)* | 1 | 3 |
| `APP.escapeRouteConstants` | `viewer/cpe_escape_route.js:705` *(as `A.`)* | 1 | 4 |
| `APP.escapeRouteCutAt` | `viewer/cpe_escape_route.js:1011` *(as `A.`)* | 1 | 3 |
| `APP.escapeRouteEaseFilmT` | `viewer/cpe_escape_route.js:762` *(as `A.`)* | 1 | 8 |
| `APP.escapeRouteEaseRate` | `viewer/cpe_escape_route.js:780` *(as `A.`)* | 1 | 16 |
| `APP.escapeRouteFmtWalk` | `viewer/cpe_escape_route.js:704` *(as `A.`)* | 1 | 7 |
| `APP.escapeRouteFor` | `viewer/cpe_escape_route.js:437` *(as `A.`)* | 1 | 2 |
| `APP.escapeRouteFrameAt` | `viewer/cpe_escape_route.js:1069` *(as `A.`)* | 1 | 3 |
| `APP.escapeRoutePlaceLabels` | `viewer/cpe_escape_route.js:1421` *(as `A.`)* | 1 | 2 |
| `APP.escapeRouteRecord` | `viewer/cpe_escape_route.js:702` *(as `A.`)* | 1 | 6 |
| `APP.escapeRouteRectsHit` | `viewer/cpe_escape_route.js:1422` *(as `A.`)* | 1 | 4 |
| `APP.escapeRouteReservedRects` | `viewer/cpe_escape_route.js:1053` *(as `A.`)* | 1 | 8 |
| `APP.escapeRouteReset` | `viewer/cpe_escape_route.js:703` *(as `A.`)* | 1 | 1 |
| `APP.escapeRouteSetRules` | `viewer/cpe_escape_route.js:661` *(as `A.`)* | 1 | 6 |
| `APP.escapeRouteStatCardAt` | `viewer/cpe_escape_route.js:844` *(as `A.`)* | 1 | 14 |
| `APP.escapeRouteStats` | `viewer/cpe_escape_route.js:1423` *(as `A.`)* | 1 | 1 |
| `APP.escapeRouteSummary` | `viewer/cpe_escape_route.js:1431` *(as `A.`)* | 1 | 3 |
| `APP.escapeRouteVisualAt` | `viewer/cpe_escape_route.js:746` *(as `A.`)* | 1 | 12 |
| `APP.escapeRouteWindow` | `viewer/cpe_escape_route.js:714` *(as `A.`)* | 1 | 13 |
| `APP.ewCutFill` | `viewer/earthworks_overlay.js:142` *(as `A.`)* | 1 | 2 |
| `APP.ewCutFillOn` | `viewer/earthworks_overlay.js:141` *(as `A.`)* | 1 | 1 |
| `APP.ewCutFillResult` | `viewer/earthworks_overlay.js:147` *(as `A.`)* | 1 | 1 |
| `APP.exitRuleModeTint` | `viewer/rule_checklist.js:663` *(as `A.`)* | 1 | 5 |
| `APP.export4D5D` | `viewer/tools.js:614` *(as `A.`)* | 1 | 8 |
| `APP.exportBcf` | `viewer/bcf_export.js:127` *(as `A.`)* | 1 | 10 |
| `APP.exportIFC` | `viewer/import.js:692` *(as `A.`)* | 1 | 5 |
| `APP.exportIfcShared` | `viewer/ifc_export_shared.js:145` *(as `A.`)* | 1 | 9 |
| `APP.exportIssuesExcel` | `viewer/excel.js:25` *(as `A.`)* | 1 | 3 |
| `APP.fault` | — *phantom* | 0 | 2 |
| `APP.faultGi` | — *phantom* | 0 | 1 |
| `APP.fieldSweepMs` | — *phantom* | 0 | 1 |
| `APP.filmBoxesArm` | `viewer/cpe_film_boxes.js:93` *(as `A.`)* | 1 | 5 |
| `APP.filmBoxesArmed` | `viewer/cpe_film_boxes.js:111` *(as `A.`)* | 1 | 1 |
| `APP.filmBoxesDisarm` | `viewer/cpe_film_boxes.js:113` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesDrawMeasure` | `viewer/cpe_film_boxes.js:327` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesDrawStatus` | `viewer/cpe_film_boxes.js:201` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesLayout` | `viewer/cpe_film_boxes.js:44` *(as `A.`)* | 1 | 6 |
| `APP.filmBoxesLayoutOf` | `viewer/cpe_film_boxes.js:110` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesMeasureLastBox` | `viewer/cpe_film_boxes.js:333` *(as `A.`)* | 3 | 4 |
| `APP.filmBoxesMeasureLingerS` | `viewer/cpe_film_boxes.js:281` *(as `A.`)* | 1 | 1 |
| `APP.filmBoxesMeasurePost` | `viewer/cpe_film_boxes.js:247` *(as `A.`)* | 1 | 11 |
| `APP.filmBoxesMeasureQueue` | `viewer/cpe_film_boxes.js:254` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesMeasureReset` | `viewer/cpe_film_boxes.js:246` *(as `A.`)* | 1 | 5 |
| `APP.filmBoxesMeasureRowCap` | `viewer/cpe_film_boxes.js:282` *(as `A.`)* | 1 | 2 |
| `APP.filmBoxesOppositeCorner` | `viewer/cpe_film_boxes.js:29` *(as `A.`)* | 1 | 3 |
| `APP.filmBoxesOverlap` | `viewer/cpe_film_boxes.js:87` *(as `A.`)* | 1 | 1 |
| `APP.filmBoxesStatusLastBox` | `viewer/cpe_film_boxes.js:209` *(as `A.`)* | 2 | 7 |
| `APP.filmBoxesStatusRowNames` | `viewer/cpe_film_boxes.js:112` *(as `A.`)* | 1 | 1 |
| `APP.filmBoxesStatusRows` | `viewer/cpe_film_boxes.js:119` *(as `A.`)* | 1 | 5 |
| `APP.filmLayer` | `viewer/maxq_start.js:975` *(as `A.`)* | 1 | 16 |
| `APP.filterBatchedMesh` | `viewer/helpers.js:62` *(as `A.`)* | 1 | 4 |
| `APP.filterByGuids` | `viewer/panels.js:1162` *(as `A.`)* | 2 | 66 |
| `APP.filterDisc` | `viewer/panels.js:1065` *(as `A.`)* | 1 | 19 |
| `APP.filterDiscs` | `viewer/panels.js:1070` *(as `A.`)* | 1 | 9 |
| `APP.filterInstancedMesh` | `viewer/helpers.js:36` *(as `A.`)* | 1 | 5 |
| `APP.filterMergedMesh` | `viewer/helpers.js:85` *(as `A.`)* | 1 | 2 |
| `APP.filterStorey` | `viewer/panels.js:1030` *(as `A.`)* | 1 | 24 |
| `APP.findCategories` | `viewer/nf_isolate_drill.js:188` *(as `A.`)* | 1 | 9 |
| `APP.findCategoryTap` | `viewer/nf_isolate_drill.js:182` *(as `A.`)* | 1 | 4 |
| `APP.findMainEntrance` | `viewer/nf_panel_search.js:868` *(as `A.`)* | 1 | 2 |
| `APP.findMeshByGuid` | `viewer/walk.js:685` *(as `A.`)* | 1 | 3 |
| `APP.findNearestDoorPosition` | `viewer/walk.js:257` *(as `A.`)* | 1 | 2 |
| `APP.findNearestWalkable` | `viewer/navigate_grid.js:533` *(as `A.`)* | 1 | 1 |
| `APP.findScope` | `viewer/nf_panel_search.js:874` *(as `A.`)* | 1 | 7 |
| `APP.findSelectSet` | `viewer/nf_isolate_drill.js:175` *(as `A.`)* | 1 | 1 |
| `APP.findSelection` | `viewer/nf_panel_search.js:873` *(as `A.`)* | 1 | 32 |
| `APP.findVerticalTransport` | `viewer/navigate_grid.js:534` *(as `A.`)* | 1 | 2 |
| `APP.flushHqOutbox` | `viewer/issues.js:431` *(as `A.`)* | 1 | 13 |
| `APP.flyActive` | `viewer/picking.js:71` *(as `A.`)* | 14 | 54 |
| `APP.flyAngle` | `viewer/picking.js:72` *(as `A.`)* | 4 | 8 |
| `APP.flyFromPos` | `viewer/picking.js:77` *(as `A.`)* | 2 | 3 |
| `APP.flyFromTarget` | `viewer/picking.js:78` *(as `A.`)* | 2 | 3 |
| `APP.flyTargetIdx` | `viewer/picking.js:74` *(as `A.`)* | 3 | 6 |
| `APP.flyTargets` | `viewer/picking.js:73` *(as `A.`)* | 2 | 17 |
| `APP.flyTick` | `viewer/tour.js:403` *(as `A.`)* | 1 | 2 |
| `APP.flyTo` | `viewer/city.js:616` *(as `A.`)* | 2 | 8 |
| `APP.flyTransitionStart` | `viewer/picking.js:76` *(as `A.`)* | 2 | 3 |
| `APP.flyTransitioning` | `viewer/picking.js:75` *(as `A.`)* | 4 | 5 |
| `APP.flyoutBeatsBuild` | `viewer/cpe_flyout_beats.js:59` *(as `A.`)* | 1 | 5 |
| `APP.flyoutBeatsCompositeOntoCanvas` | `viewer/cpe_flyout_beats.js:230` *(as `A.`)* | 1 | 4 |
| `APP.flyoutBeatsDispose` | `viewer/cpe_flyout_beats.js:251` *(as `A.`)* | 1 | 5 |
| `APP.flyoutBeatsReport` | `viewer/cpe_flyout_beats.js:249` *(as `A.`)* | 1 | 1 |
| `APP.flyoutBeatsWindows` | `viewer/cpe_flyout_beats.js:250` *(as `A.`)* | 1 | 1 |
| `APP.flythruBestPerClass` | `viewer/cpe_flythru_dims.js:84` *(as `A.`)* | 1 | 1 |
| `APP.flythruBoxCorners` | `viewer/cpe_flythru_dims.js:529` *(as `A.`)* | 1 | 1 |
| `APP.flythruBoxPerimeter` | `viewer/cpe_flythru_dims.js:547` *(as `A.`)* | 1 | 1 |
| `APP.flythruCouldRead` | `viewer/cpe_flythru_dims.js:569` *(as `A.`)* | 1 | 1 |
| `APP.flythruCueCaptionAt` | `viewer/cpe_flythru_cues.js:329` *(as `A.`)* | 1 | 7 |
| `APP.flythruCueInk` | `viewer/cpe_flythru_dims.js:723` *(as `A.`)* | 1 | 1 |
| `APP.flythruCuesApplyVisual` | `viewer/cpe_flythru_cues.js:364` *(as `A.`)* | 1 | 10 |
| `APP.flythruCuesBuild` | `viewer/cpe_flythru_cues.js:166` *(as `A.`)* | 1 | 17 |
| `APP.flythruCuesCompositeOntoCanvas` | `viewer/cpe_flythru_cues.js:504` *(as `A.`)* | 1 | 9 |
| `APP.flythruCuesDispose` | `viewer/cpe_flythru_cues.js:572` *(as `A.`)* | 1 | 5 |
| `APP.flythruCuesWindows` | `viewer/cpe_flythru_cues.js:495` *(as `A.`)* | 1 | 13 |
| `APP.flythruDatumAt` | `viewer/cpe_flythru_datum.js:417` *(as `A.`)* | 1 | 6 |
| `APP.flythruDatumBuild` | `viewer/cpe_flythru_datum.js:209` *(as `A.`)* | 1 | 16 |
| `APP.flythruDatumCompositeOntoCanvas` | `viewer/cpe_flythru_datum.js:515` *(as `A.`)* | 1 | 11 |
| `APP.flythruDatumDispose` | `viewer/cpe_flythru_datum.js:917` *(as `A.`)* | 1 | 6 |
| `APP.flythruDatumFigures` | `viewer/cpe_flythru_datum.js:903` *(as `A.`)* | 1 | 5 |
| `APP.flythruDatumSetLife2` | `viewer/cpe_flythru_datum.js:73` *(as `A.`)* | 1 | 5 |
| `APP.flythruDedupe` | `viewer/cpe_flythru_dims.js:490` *(as `A.`)* | 1 | 3 |
| `APP.flythruDepthSpan` | `viewer/cpe_flythru_dims.js:210` *(as `A.`)* | 1 | 1 |
| `APP.flythruDrawDim` | `viewer/cpe_flythru_cues.js:492` *(as `A.`)* | 1 | 8 |
| `APP.flythruDrawPanel` | `viewer/cpe_flythru_cues.js:492` *(as `A.`)* | 1 | 4 |
| `APP.flythruDrawStateAt` | `viewer/cpe_flythru_dims.js:905` *(as `A.`)* | 1 | 1 |
| `APP.flythruEaseScore` | `viewer/cpe_flythru_dims.js:165` *(as `A.`)* | 1 | 4 |
| `APP.flythruFrameMap` | `viewer/cpe_flythru_dims.js:291` *(as `A.`)* | 1 | 4 |
| `APP.flythruGapsAlong` | `viewer/cpe_flythru_dims.js:695` *(as `A.`)* | 1 | 7 |
| `APP.flythruGate` | `viewer/cpe_flythru_dims.js:594` *(as `A.`)* | 1 | 10 |
| `APP.flythruGateCheap` | `viewer/cpe_flythru_dims.js:579` *(as `A.`)* | 1 | 1 |
| `APP.flythruHoldWindow` | `viewer/cpe_flythru_dims.js:832` *(as `A.`)* | 1 | 3 |
| `APP.flythruIsOutdoors` | `viewer/cpe_flythru_dims.js:809` *(as `A.`)* | 1 | 1 |
| `APP.flythruIsStatementCue` | `viewer/cpe_flythru_dims.js:884` *(as `A.`)* | 1 | 1 |
| `APP.flythruLabelPlace` | `viewer/cpe_flythru_dims.js:747` *(as `A.`)* | 1 | 1 |
| `APP.flythruLuminance` | `viewer/cpe_flythru_dims.js:799` *(as `A.`)* | 1 | 1 |
| `APP.flythruMaxDist` | `viewer/cpe_flythru_dims.js:438` *(as `A.`)* | 1 | 3 |
| `APP.flythruPathWindows` | `viewer/cpe_flythru_dims.js:407` *(as `A.`)* | 1 | 8 |
| `APP.flythruPerimeterLoop` | `viewer/cpe_flythru_dims.js:454` *(as `A.`)* | 1 | 1 |
| `APP.flythruPreCue` | `viewer/cpe_flythru_dims.js:345` *(as `A.`)* | 1 | 1 |
| `APP.flythruProj` | `viewer/cpe_flythru_cues.js:492` *(as `A.`)* | 1 | 9 |
| `APP.flythruReentryFrac` | `viewer/cpe_flythru_dims.js:875` *(as `A.`)* | 1 | 1 |
| `APP.flythruScaleState` | `viewer/cpe_flythru_dims.js:61` *(as `A.`)* | 1 | 1 |
| `APP.flythruSceneToDb` | `viewer/cpe_flythru_dims.js:319` *(as `A.`)* | 1 | 1 |
| `APP.flythruSchedule` | `viewer/cpe_flythru_dims.js:115` *(as `A.`)* | 1 | 4 |
| `APP.flythruSemantics` | `viewer/cpe_flythru_dims.js:248` *(as `A.`)* | 1 | 3 |
| `APP.flythruSetScale` | `viewer/cpe_flythru_dims.js:48` *(as `A.`)* | 1 | 4 |
| `APP.flythruShouldShow` | `viewer/cpe_flythru_dims.js:877` *(as `A.`)* | 1 | 1 |
| `APP.focusElement` | `viewer/nf_panel_search.js:895` *(as `A.`)* | 1 | 38 |
| `APP.focusedGuids` | `viewer/nf_panel_search.js:956` *(as `A.`)* | 3 | 10 |
| `APP.foldRail` | `viewer/panels.js:2787` *(as `A.`)* | 1 | 1 |
| `APP.forEach` | — *phantom* | 0 | 1 |
| `APP.freezePerfBuild` | — *phantom* | 0 | 2 |
| `APP.freezePerfCompositeOntoCanvas` | — *phantom* | 0 | 2 |
| `APP.friendlyName` | `viewer/nf_panel_search.js:869` *(as `A.`)* | 1 | 23 |
| `APP.fromCell` | `viewer/navigate_grid.js:531` *(as `A.`)* | 1 | 2 |
| `APP.gate` | — *phantom* | 0 | 6 |
| `APP.gateRecordFor` | `erp/idempiere.html:1679` | 1 | 1 |
| `APP.gazeAcquireCap` | `viewer/fx_cpe_reveal_bands.js:1122` *(as `A.`)* | 1 | 6 |
| `APP.gazeAcquireStep` | `viewer/fx_cpe_reveal_bands.js:1123` *(as `A.`)* | 1 | 3 |
| `APP.generateQR` | `viewer/helpers.js:391` *(as `A.`)* | 1 | 4 |
| `APP.geoFor` | `viewer/streaming.js:3040` *(as `A.`)* | 1 | 13 |
| `APP.getDiffDetail` | `viewer/diff.js:168` *(as `A.`)* | 1 | 1 |
| `APP.getFromTeam` | `viewer/issues.js:459` *(as `A.`)* | 1 | 8 |
| `APP.getMissions` | `viewer/mission_inbox.js:78` *(as `A.`)* | 1 | 2 |
| `APP.getRoomGraph` | `viewer/nf_tree_lens.js:778` *(as `A.`)* | 3 | 57 |
| `APP.getRouteTemplate` | `viewer/navigate_grid.js:540` *(as `A.`)* | 1 | 3 |
| `APP.ghostGroundArm` | `viewer/maxq_start.js:2719` | 1 | 9 |
| `APP.ghostGroundAt` | `viewer/maxq_start.js:2720` | 1 | 10 |
| `APP.ghostGroundDebugState` | `viewer/maxq_start.js:2726` | 1 | 3 |
| `APP.ghostGroundRestore` | `viewer/maxq_start.js:2721` | 1 | 8 |
| `APP.giBlown` | — *phantom* | 0 | 2 |
| `APP.glassMs` | — *phantom* | 0 | 1 |
| `APP.glassReflDark` | — *phantom* | 0 | 1 |
| `APP.goBackStep` | `viewer/navigate_engine.js:475` *(as `A.`)* | 1 | 1 |
| `APP.goThereFrame` | `viewer/go_there.js:494` *(as `A.`)* | 1 | 1 |
| `APP.goThereWalk` | `viewer/go_there.js:478` *(as `A.`)* | 1 | 9 |
| `APP.graphAStar` | `viewer/navigate_grid.js:537` *(as `A.`)* | 1 | 2 |
| `APP.graphPathToWaypoints` | `viewer/navigate_grid.js:539` *(as `A.`)* | 1 | 2 |
| `APP.ground` | `viewer/scene.js:465` *(as `A.`)* | 1 | 175 |
| `APP.groundIfcZ` | `viewer/tools.js:156` *(as `A.`)* | 1 | 12 |
| `APP.guidForHit` | `viewer/hover_name.js:72` *(as `A.`)* | 1 | 4 |
| `APP.guidMap` | `viewer/city.js:827` *(as `A.`)* | 6 | 477 |
| `APP.handleMeasureClick` | `viewer/measure.js:1191` *(as `A.`)* | 1 | 2 |
| `APP.handleMeasureDblClick` | `viewer/measure.js:1456` *(as `A.`)* | 1 | 4 |
| `APP.handleMeasureRightClick` | `viewer/measure.js:1479` *(as `A.`)* | 1 | 4 |
| `APP.handleWallXray` | `viewer/walk.js:582` *(as `A.`)* | 1 | 2 |
| `APP.hear` | — *phantom* | 0 | 7 |
| `APP.hemi` | `viewer/scene.js:224` *(as `A.`)* | 1 | 79 |
| `APP.here` | — *phantom* | 0 | 1 |
| `APP.hereAnchor` | `viewer/go_there.js:686` *(as `A.`)* | 1 | 5 |
| `APP.hiddenDiscs` | `viewer/panels.js:1051` *(as `A.`)* | 1 | 65 |
| `APP.hideEarthworksPanel` | `viewer/earthworks_overlay.js:182` *(as `A.`)* | 1 | 2 |
| `APP.hideRoadReport` | `viewer/road_report.js:152` *(as `A.`)* | 1 | 4 |
| `APP.hideRoadStandards` | `viewer/road_standards.js:126` *(as `A.`)* | 1 | 5 |
| `APP.hideRoadworksPanel` | `viewer/earthworks_overlay.js:190` *(as `A.`)* | 1 | 2 |
| `APP.highlightElement` | `viewer/nf_panel_search.js:867` *(as `A.`)* | 1 | 5 |
| `APP.host` | — *phantom* | 0 | 1 |
| `APP.hoverGuidAt` | `viewer/hover_name.js:124` *(as `A.`)* | 1 | 3 |
| `APP.hoverHighlight` | `viewer/tools.js:3011` *(as `A.`)* | 3 | 8 |
| `APP.hudCue` | `viewer/hud_cue.js:187` *(as `A.`)* | 1 | 31 |
| `APP.hudCueOff` | `viewer/hud_cue.js:196` *(as `A.`)* | 1 | 1 |
| `APP.hudCueReset` | `viewer/hud_cue.js:188` *(as `A.`)* | 1 | 2 |
| `APP.hudCueStats` | `viewer/hud_cue.js:197` *(as `A.`)* | 1 | 5 |
| `APP.hudCueTick` | `viewer/hud_cue.js:195` *(as `A.`)* | 1 | 7 |
| `APP.hudDevice` | `viewer/hud_cue.js:190` *(as `A.`)* | 3 | 12 |
| `APP.hudDeviceLive` | `viewer/hud_cue.js:107` *(as `A.`)* | 4 | 13 |
| `APP.hudGoLive` | `viewer/hud_cue.js:189` *(as `A.`)* | 2 | 6 |
| `APP.icon` | `viewer/panels.js:196` *(as `A.`)* | 1 | 15 |
| `APP.id` | — *phantom* | 0 | 18 |
| `APP.ifc2three` | `viewer/scene.js:523` *(as `A.`)* | 4 | 418 |
| `APP.ifc2threeDir` | `viewer/scene.js:536` *(as `A.`)* | 1 | 11 |
| `APP.ifcFrameChoice` | `viewer/ifc_export_shared.js:136` *(as `A.`)* | 1 | 14 |
| `APP.ifcSchemaChoice` | `viewer/ifc_export_shared.js:133` *(as `A.`)* | 1 | 5 |
| `APP.ifcScopeChoice` | `viewer/export_menu.js:19` *(as `A.`)* | 1 | 3 |
| `APP.importBcfBytes` | `viewer/bcf_import.js:41` *(as `A.`)* | 1 | 3 |
| `APP.importBcfFiles` | `viewer/bcf_import.js:82` *(as `A.`)* | 1 | 2 |
| `APP.importIFC` | `viewer/import.js:151` *(as `A.`)* | 1 | 3 |
| `APP.importMesh` | `viewer/import.js:445` *(as `A.`)* | 1 | 3 |
| `APP.importMultiIFC` | `viewer/import.js:275` *(as `A.`)* | 1 | 14 |
| `APP.indoorBeatsAt` | `viewer/cpe_indoor_beats.js:249` *(as `A.`)* | 1 | 5 |
| `APP.indoorBeatsBuild` | `viewer/cpe_indoor_beats.js:33` *(as `A.`)* | 1 | 7 |
| `APP.indoorBeatsCompositeOntoCanvas` | `viewer/cpe_indoor_beats.js:264` *(as `A.`)* | 1 | 4 |
| `APP.indoorBeatsDispose` | `viewer/cpe_indoor_beats.js:319` *(as `A.`)* | 1 | 5 |
| `APP.indoorBeatsReport` | `viewer/cpe_indoor_beats.js:318` *(as `A.`)* | 1 | 5 |
| `APP.init` | `viewer/streaming.js:4162` *(as `A.`)* | 1 | 2 |
| `APP.initCity` | `viewer/city.js:314` *(as `A.`)* | 1 | 3 |
| `APP.inl` | — *phantom* | 0 | 1 |
| `APP.inputWasVoice` | `viewer/nf_isolate_drill.js:471` *(as `A.`)* | 7 | 9 |
| `APP.integrity` | — *phantom* | 0 | 2 |
| `APP.interpolateWalkPath` | `viewer/tour.js:2391` *(as `A.`)* | 1 | 1 |
| `APP.isCivilModel` | `viewer/streaming.js:337` *(as `A.`)* | 2 | 93 |
| `APP.isIn2DView` | `viewer/grid_overlay.js:1732` *(as `A.`)* | 1 | 1 |
| `APP.isolateRoom` | `viewer/panels.js:1203` *(as `A.`)* | 1 | 2 |
| `APP.kernelOps` | — *phantom* | 0 | 4 |
| `APP.key` | — *phantom* | 0 | 1 |
| `APP.lazy` | `viewer/main.js:1592` | 2 | 145 |
| `APP.leaveWalkMode` | `viewer/walk.js:27` *(as `A.`)* | 1 | 5 |
| `APP.ledgerTickerApplyVisual` | `viewer/cpe_ledger_ticker.js:202` *(as `A.`)* | 1 | 3 |
| `APP.ledgerTickerBuild` | `viewer/cpe_ledger_ticker.js:57` *(as `A.`)* | 1 | 3 |
| `APP.ledgerTickerCompositeOntoCanvas` | `viewer/cpe_ledger_ticker.js:241` *(as `A.`)* | 1 | 5 |
| `APP.ledgerTickerDispose` | `viewer/cpe_ledger_ticker.js:285` *(as `A.`)* | 1 | 5 |
| `APP.ledgerTickerRowText` | `viewer/cpe_ledger_ticker.js:263` *(as `A.`)* | 1 | 4 |
| `APP.length` | — *phantom* | 0 | 17 |
| `APP.libDb` | `viewer/city.js:718` *(as `A.`)* | 14 | 98 |
| `APP.lightTheme` | `viewer/tools.js:668` *(as `A.`)* | 2 | 19 |
| `APP.line` | — *phantom* | 0 | 1 |
| `APP.linearBeatBuild` | `viewer/cpe_linear_beat.js:47` *(as `A.`)* | 1 | 8 |
| `APP.linearBeatCompositeOntoCanvas` | `viewer/cpe_linear_beat.js:171` *(as `A.`)* | 1 | 4 |
| `APP.linearBeatDispose` | `viewer/cpe_linear_beat.js:191` *(as `A.`)* | 1 | 5 |
| `APP.linearBeatReport` | `viewer/cpe_linear_beat.js:190` *(as `A.`)* | 1 | 5 |
| `APP.listMissions` | `viewer/mission_inbox.js:51` *(as `A.`)* | 1 | 4 |
| `APP.listRooms` | `viewer/panels.js:1191` *(as `A.`)* | 1 | 2 |
| `APP.listening` | — *phantom* | 0 | 1 |
| `APP.load` | — *phantom* | 0 | 2 |
| `APP.loadCityManual` | `viewer/city.js:306` *(as `A.`)* | 1 | 1 |
| `APP.loadFromHash` | `viewer/streaming.js:4809` *(as `A.`)* | 1 | 2 |
| `APP.loadMission` | `viewer/task_mission.js:138` *(as `A.`)* | 1 | 21 |
| `APP.loadMissionFromUrl` | `viewer/task_mission.js:168` *(as `A.`)* | 1 | 2 |
| `APP.loadNavigate` | `viewer/main.js:157` | 1 | 159 |
| `APP.loadPathApplyVisual` | `viewer/lp_apply_restore.js:13` *(as `A.`)* | 1 | 7 |
| `APP.loadPathBackdropApply` | `viewer/lp_backdrop_diag.js:294` *(as `A.`)* | 1 | 1 |
| `APP.loadPathBackdropRestore` | `viewer/lp_backdrop_diag.js:295` *(as `A.`)* | 1 | 1 |
| `APP.loadPathBuild` | `viewer/lp_build.js:162` *(as `A.`)* | 1 | 3 |
| `APP.loadPathCardOn` | `viewer/lp_hud.js:774` *(as `A.`)* | 1 | 3 |
| `APP.loadPathCompositeOntoCanvas` | `viewer/lp_hud.js:776` *(as `A.`)* | 1 | 5 |
| `APP.loadPathDispose` | `viewer/lp_hud.js:838` *(as `A.`)* | 1 | 5 |
| `APP.loadRuleSet` | `viewer/rule_checklist.js:810` *(as `A.`)* | 1 | 3 |
| `APP.loadWizard` | `viewer/main.js:308` | 1 | 2 |
| `APP.logs` | — *phantom* | 0 | 1 |
| `APP.lookup` | — *phantom* | 0 | 1 |
| `APP.lvl` | — *phantom* | 0 | 1 |
| `APP.map` | — *phantom* | 0 | 1 |
| `APP.markDirty` | `viewer/fx_still_refine.js:442` *(as `A.`)* | 4 | 479 |
| `APP.markEdited` | `viewer/scene.js:680` *(as `A.`)* | 1 | 4 |
| `APP.master` | — *phantom* | 0 | 1 |
| `APP.matchStairsToStoreys` | `viewer/navigate_grid.js:535` *(as `A.`)* | 1 | 2 |
| `APP.materializeZones` | — *phantom* | 0 | 2 |
| `APP.maxqStatusDayRoomSegs` | `viewer/maxq_start.js:2732` | 1 | 13 |
| `APP.measureActive` | `viewer/main.js:1235` | 4 | 32 |
| `APP.measureFirstMarker` | `viewer/measure.js:1163` *(as `A.`)* | 5 | 9 |
| `APP.measureFirstPoint` | `viewer/measure.js:1162` *(as `A.`)* | 5 | 8 |
| `APP.measureGroup` | `viewer/picking.js:66` *(as `A.`)* | 1 | 24 |
| `APP.measureLabels` | `viewer/measure.js:1161` *(as `A.`)* | 3 | 24 |
| `APP.mem` | — *phantom* | 0 | 1 |
| `APP.memLedger` | `viewer/streaming.js:1328` *(as `A.`)* | 1 | 7 |
| `APP.menuTo` | — *phantom* | 0 | 1 |
| `APP.mepSmoothNormals` | `viewer/streaming.js:144` *(as `A.`)* | 1 | 9 |
| `APP.meshCache` | `viewer/scene.js:478` *(as `A.`)* | 2 | 38 |
| `APP.meshSolidVolume` | `viewer/cpe_road_panels.js:16` *(as `A.`)* | 1 | 4 |
| `APP.minAreaRect` | `viewer/tools.js:1356` *(as `A.`)* | 1 | 5 |
| `APP.missionAnchor` | `viewer/task_mission.js:339` *(as `A.`)* | 1 | 6 |
| `APP.missionRadius` | `viewer/mission_processor.js:129` *(as `A.`)* | 1 | 4 |
| `APP.missionSheetClosed` | `viewer/task_mission.js:267` *(as `A.`)* | 1 | 12 |
| `APP.missionState` | `viewer/task_mission.js:380` *(as `A.`)* | 1 | 19 |
| `APP.missionsSheetClosed` | `viewer/mission_inbox.js:40` *(as `A.`)* | 1 | 4 |
| `APP.modelOffset` | `viewer/scene.js:482` *(as `A.`)* | 1 | 114 |
| `APP.mouse` | `viewer/scene.js:520` *(as `A.`)* | 1 | 13 |
| `APP.n` | — *phantom* | 0 | 6 |
| `APP.navActive` | `viewer/navigate.js:31` *(as `A.`)* | 4 | 11 |
| `APP.navCurrentStep` | `viewer/navigate.js:32` *(as `A.`)* | 8 | 12 |
| `APP.navJumpToEnd` | `viewer/navigate_engine.js:213` *(as `A.`)* | 1 | 4 |
| `APP.nearestNode` | `viewer/navigate_grid.js:538` *(as `A.`)* | 1 | 1 |
| `APP.needGeoDb` | `viewer/streaming.js:3123` *(as `A.`)* | 1 | 3 |
| `APP.nightFixtureColor` | `viewer/tools.js:1655` *(as `A.`)* | 1 | 6 |
| `APP.nightFixtureShape` | `viewer/tools.js:1434` *(as `A.`)* | 1 | 5 |
| `APP.nightIsExitSign` | `viewer/tools.js:1319` *(as `A.`)* | 1 | 3 |
| `APP.nightLightColor` | `viewer/tools.js:1323` *(as `A.`)* | 1 | 5 |
| `APP.nightLightIntensityMult` | `viewer/tools.js:1693` *(as `A.`)* | 1 | 2 |
| `APP.nlpMissExport` | `viewer/nlp.js:267` *(as `A.`)* | 1 | 1 |
| `APP.nlpMissLog` | `viewer/nlp.js:266` *(as `A.`)* | 1 | 2 |
| `APP.obj` | — *phantom* | 0 | 1 |
| `APP.onSectionOff` | — *phantom* | 0 | 2 |
| `APP.onSectionSliderChange` | — *phantom* | 0 | 2 |
| `APP.onTaskArrive` | `viewer/task_mission.js:88` *(as `A.`)* | 2 | 10 |
| `APP.openCacheDB` | `viewer/scene.js:615` *(as `A.`)* | 1 | 28 |
| `APP.openClashReply` | `viewer/clash_reply.js:228` *(as `A.`)* | 1 | 6 |
| `APP.openExportMenu` | `viewer/export_menu.js:110` *(as `A.`)* | 1 | 7 |
| `APP.openFindPanel` | `viewer/main.js:305` | 2 | 116 |
| `APP.openGoThere` | `viewer/go_there.js:553` *(as `A.`)* | 1 | 5 |
| `APP.openImported` | `viewer/import.js:539` *(as `A.`)* | 1 | 13 |
| `APP.openMissionInbox` | `viewer/mission_inbox.js:43` *(as `A.`)* | 1 | 5 |
| `APP.openMissionRow` | `viewer/mission_inbox.js:98` *(as `A.`)* | 1 | 2 |
| `APP.openModelDb` | `viewer/scene.js:1744` *(as `A.`)* | 1 | 39 |
| `APP.openNlTalk` | `viewer/nlp.js:1053` *(as `A.`)* | 1 | 3 |
| `APP.openShareSheet` | `viewer/import.js:610` *(as `A.`)* | 2 | 5 |
| `APP.openSiteCamera` | `viewer/sitecam.js:73` *(as `A.`)* | 1 | 10 |
| `APP.openTab` | — *phantom* | 0 | 2 |
| `APP.order` | — *phantom* | 0 | 2 |
| `APP.orgId` | `erp/idempiere.html:1669` | 1 | 32 |
| `APP.page` | — *phantom* | 0 | 6 |
| `APP.pageErrors` | — *phantom* | 0 | 1 |
| `APP.paramsToParas` | — *phantom* | 0 | 1 |
| `APP.parasToParams` | — *phantom* | 0 | 1 |
| `APP.partsView` | `viewer/parts_view.js:55` *(as `A.`)* | 1 | 3 |
| `APP.partsViewRows` | `viewer/parts_view.js:69` *(as `A.`)* | 1 | 1 |
| `APP.patch` | — *phantom* | 0 | 1 |
| `APP.pathOverviewCompositeOntoCanvas` | `viewer/cpe_path_overview.js:170` *(as `A.`)* | 1 | 8 |
| `APP.pathOverviewLastBox` | `viewer/cpe_path_overview.js:183` *(as `A.`)* | 2 | 4 |
| `APP.pathOverviewPrepare` | `viewer/cpe_path_overview.js:76` *(as `A.`)* | 1 | 13 |
| `APP.pathOverviewToBox` | `viewer/cpe_path_overview.js:148` *(as `A.`)* | 1 | 9 |
| `APP.pauseStillRefineForGI` | `viewer/fx_still_refine.js:1244` *(as `A.`)* | 1 | 5 |
| `APP.peekClashList` | `viewer/measure.js:849` *(as `A.`)* | 1 | 3 |
| `APP.peekPanel` | `viewer/panels.js:329` *(as `A.`)* | 1 | 5 |
| `APP.pg` | — *phantom* | 0 | 7 |
| `APP.pickDraftLines` | `viewer/mission_processor.js:546` *(as `A.`)* | 1 | 2 |
| `APP.pinstanceList` | — *phantom* | 0 | 1 |
| `APP.placeLabelFor` | `viewer/cpe_sun_compass.js:622` *(as `A.`)* | 1 | 3 |
| `APP.placeTableLoad` | `viewer/cpe_sun_compass.js:599` *(as `A.`)* | 1 | 3 |
| `APP.pointerDownPos` | `viewer/scene.js:488` *(as `A.`)* | 1 | 7 |
| `APP.populateActive` | `viewer/fx_props_staffage.js:1678` *(as `A.`)* | 1 | 5 |
| `APP.populateBuildingList` | `viewer/panels.js:1218` *(as `A.`)* | 1 | 7 |
| `APP.populateDiscs` | `viewer/panels.js:1053` *(as `A.`)* | 1 | 7 |
| `APP.populateStoreys` | `viewer/panels.js:1027` *(as `A.`)* | 1 | 7 |
| `APP.poses` | — *phantom* | 0 | 4 |
| `APP.preProcessRouteTemplates` | `viewer/navigate_controls.js:68` *(as `A.`)* | 1 | 1 |
| `APP.prepareMission` | `viewer/mission_processor.js:168` *(as `A.`)* | 1 | 15 |
| `APP.prepareMissionUi` | `viewer/mission_processor.js:844` *(as `A.`)* | 1 | 2 |
| `APP.prepareMovementMission` | `viewer/mission_processor.js:571` *(as `A.`)* | 1 | 2 |
| `APP.preparePickMission` | `viewer/mission_processor.js:630` *(as `A.`)* | 1 | 8 |
| `APP.preparePickMissionUi` | `viewer/mission_processor.js:828` *(as `A.`)* | 1 | 1 |
| `APP.prepareProjectPickMission` | `viewer/mission_processor.js:760` *(as `A.`)* | 1 | 1 |
| `APP.printQRSheet` | `viewer/helpers.js:442` *(as `A.`)* | 1 | 3 |
| `APP.probeGradeHdr` | — *phantom* | 0 | 2 |
| `APP.probes` | — *phantom* | 0 | 2 |
| `APP.queryWalkPath` | `viewer/tour.js:2070` *(as `A.`)* | 1 | 1 |
| `APP.queueHqFiles` | `viewer/task_mission.js:92` *(as `A.`)* | 3 | 6 |
| `APP.quickShare` | `viewer/share.js:636` *(as `A.`)* | 1 | 7 |
| `APP.railMembers` | `viewer/panels.js:2139` *(as `A.`)* | 1 | 1 |
| `APP.railOnScreen` | `viewer/panels.js:2785` *(as `A.`)* | 1 | 1 |
| `APP.raycaster` | `viewer/scene.js:519` *(as `A.`)* | 1 | 18 |
| `APP.ready` | — *phantom* | 0 | 3 |
| `APP.realAt` | `viewer/chainage_grid.js:209` *(as `A.`)* | 1 | 1 |
| `APP.receiveConstruction` | `viewer/mission_processor.js:727` *(as `A.`)* | 1 | 1 |
| `APP.refreshSectionModes` | `viewer/tools.js:493` *(as `A.`)* | 1 | 8 |
| `APP.registerHudDevice` | `viewer/hud_cue.js:191` *(as `A.`)* | 1 | 6 |
| `APP.renderImportCards` | `viewer/import.js:623` *(as `A.`)* | 1 | 10 |
| `APP.renderer` | `viewer/scene.js:141` *(as `A.`)* | 1 | 705 |
| `APP.replayTeamWalk` | `viewer/issues.js:533` *(as `A.`)* | 1 | 2 |
| `APP.reportBug` | `viewer/helpers.js:204` *(as `A.`)* | 1 | 6 |
| `APP.reportError` | `viewer/error_reporter.js:112` *(as `A.`)* | 2 | 10 |
| `APP.requestLedger` | `viewer/request_ledger.js:24` *(as `A.`)* | 1 | 22 |
| `APP.requestRender` | — *phantom* | 0 | 2 |
| `APP.requestResolver` | `viewer/mission_processor.js:116` *(as `A.`)* | 1 | 2 |
| `APP.resetCinemaGhostLens` | `viewer/nf_panel_search.js:170` *(as `A.`)* | 1 | 7 |
| `APP.resetToStart` | `viewer/navigate_engine.js:476` *(as `A.`)* | 1 | 1 |
| `APP.resident` | — *phantom* | 0 | 4 |
| `APP.resourcePanelAt` | `viewer/cpe_resource_panel.js:50` *(as `A.`)* | 1 | 8 |
| `APP.resourcePanelCompositeOntoCanvas` | `viewer/cpe_resource_panel.js:1347` *(as `A.`)* | 1 | 4 |
| `APP.resourcePanelFrozenAt` | `viewer/cpe_resource_panel.js:434` *(as `A.`)* | 1 | 3 |
| `APP.resourcePanelHoldAt` | `viewer/cpe_resource_panel.js:378` *(as `A.`)* | 1 | 3 |
| `APP.resourcePanelLastBox` | `viewer/cpe_resource_panel.js:1394` *(as `A.`)* | 2 | 6 |
| `APP.resourcePanelLightDir` | `viewer/cpe_resource_panel.js:451` *(as `A.`)* | 1 | 2 |
| `APP.restoreWallXray` | `viewer/walk.js:689` *(as `A.`)* | 1 | 3 |
| `APP.roadPanelsBuild` | `viewer/cpe_road_panels.js:82` *(as `A.`)* | 1 | 4 |
| `APP.roadPanelsCardOf` | `viewer/cpe_road_panels.js:287` *(as `A.`)* | 1 | 9 |
| `APP.roadPanelsCompositeOntoCanvas` | `viewer/cpe_road_panels.js:257` *(as `A.`)* | 1 | 7 |
| `APP.roadPanelsDispose` | `viewer/cpe_road_panels.js:300` *(as `A.`)* | 1 | 5 |
| `APP.roadPanelsLastBox` | `viewer/cpe_road_panels.js:255` *(as `A.`)* | 4 | 6 |
| `APP.roadPanelsSlots` | `viewer/cpe_road_panels.js:286` *(as `A.`)* | 1 | 1 |
| `APP.roadReportOpen` | `viewer/road_report.js:151` *(as `A.`)* | 1 | 4 |
| `APP.roadStandardsOpen` | `viewer/road_standards.js:125` *(as `A.`)* | 1 | 4 |
| `APP.roadworksPanelOpen` | `viewer/earthworks_overlay.js:191` *(as `A.`)* | 1 | 4 |
| `APP.role` | — *phantom* | 0 | 4 |
| `APP.roleId` | `erp/idempiere.html:1670` | 7 | 69 |
| `APP.roleOrgWhere` | `erp/idempiere.html:2966` | 1 | 2 |
| `APP.roomTitleApplyHold` | `viewer/cpe_room_title.js:799` *(as `A.`)* | 1 | 10 |
| `APP.roomTitleApplyLead` | `viewer/cpe_room_title.js:747` *(as `A.`)* | 1 | 12 |
| `APP.roomTitleBandSize` | `viewer/cpe_room_title.js:859` *(as `A.`)* | 1 | 1 |
| `APP.roomTitleBuildTimeline` | `viewer/cpe_room_title.js:470` *(as `A.`)* | 1 | 20 |
| `APP.roomTitleCompositeOntoCanvas` | `viewer/cpe_room_title.js:868` *(as `A.`)* | 1 | 16 |
| `APP.roomTitleContainProbe` | `viewer/cpe_room_title.js:249` *(as `A.`)* | 1 | 3 |
| `APP.roomTitleFinalText` | `viewer/cpe_room_title.js:842` *(as `A.`)* | 1 | 4 |
| `APP.roomTitleGazeProbe` | `viewer/cpe_room_title.js:254` *(as `A.`)* | 1 | 13 |
| `APP.roomTitleGazeSingleProbe` | `viewer/cpe_room_title.js:265` *(as `A.`)* | 1 | 4 |
| `APP.roomTitleLiveStart` | `viewer/cpe_room_title.js:929` *(as `A.`)* | 4 | 5 |
| `APP.roomTitleLiveStop` | `viewer/cpe_room_title.js:957` *(as `A.`)* | 1 | 1 |
| `APP.roomTitleLiveTick` | `viewer/cpe_room_title.js:939` *(as `A.`)* | 1 | 1 |
| `APP.roomTitleOpacityAt` | `viewer/cpe_room_title.js:817` *(as `A.`)* | 1 | 10 |
| `APP.roomTitleSightProbe` | `viewer/cpe_room_title.js:355` *(as `A.`)* | 1 | 3 |
| `APP.routeSOf` | `viewer/chainage_grid.js:215` *(as `A.`)* | 1 | 1 |
| `APP.rowBytes` | — *phantom* | 0 | 4 |
| `APP.rowFileDelta` | — *phantom* | 0 | 3 |
| `APP.rowRaw` | — *phantom* | 0 | 1 |
| `APP.rows` | — *phantom* | 0 | 5 |
| `APP.ruleFindingsFilm` | `viewer/rule_findings_film.js:715` *(as `A.`)* | 1 | 9 |
| `APP.ruleFindingsFilmBuild` | `viewer/rule_findings_film.js:280` *(as `A.`)* | 1 | 4 |
| `APP.ruleFindingsFilmCompositeOntoCanvas` | `viewer/rule_findings_film.js:440` *(as `A.`)* | 1 | 3 |
| `APP.ruleFindingsFilmDispose` | `viewer/rule_findings_film.js:718` *(as `A.`)* | 1 | 1 |
| `APP.ruleFindingsFilmReport` | `viewer/rule_findings_film.js:717` *(as `A.`)* | 1 | 1 |
| `APP.ruleTintShowOnly` | `viewer/rule_checklist.js:632` *(as `A.`)* | 1 | 3 |
| `APP.runPanelAction` | `viewer/panels.js:1916` *(as `A.`)* | 1 | 3 |
| `APP.rvtOpenOn` | `viewer/scene.js:1682` *(as `A.`)* | 1 | 7 |
| `APP.said` | — *phantom* | 0 | 7 |
| `APP.saveLines` | — *phantom* | 0 | 1 |
| `APP.saveModelDb` | `viewer/scene.js:1037` *(as `A.`)* | 1 | 16 |
| `APP.saveMs` | — *phantom* | 0 | 1 |
| `APP.saveSectionFromScissors` | `viewer/grid_overlay.js:1722` *(as `A.`)* | 1 | 1 |
| `APP.saveWallMs` | — *phantom* | 0 | 1 |
| `APP.savedBytes` | — *phantom* | 0 | 2 |
| `APP.savedStreams` | `viewer/streaming.js:17` *(as `A.`)* | 1 | 8 |
| `APP.scene` | `viewer/scene.js:161` *(as `A.`)* | 1 | 943 |
| `APP.sceneScopeBuilding` | `viewer/streaming.js:323` *(as `A.`)* | 1 | 5 |
| `APP.sched` | — *phantom* | 0 | 2 |
| `APP.scheduleKindChoice` | `viewer/export_menu.js:14` *(as `A.`)* | 1 | 1 |
| `APP.screenshot` | `viewer/tools.js:632` *(as `A.`)* | 2 | 6 |
| `APP.sectionAxis` | `viewer/section_cut.js:834` | 4 | 16 |
| `APP.sectionMax` | `viewer/tools.js:485` *(as `A.`)* | 2 | 4 |
| `APP.sectionMin` | `viewer/tools.js:484` *(as `A.`)* | 2 | 4 |
| `APP.sectionModes` | `viewer/tools.js:489` *(as `A.`)* | 1 | 16 |
| `APP.sectionOn` | `viewer/civil_sections.js:165` *(as `A.`)* | 8 | 34 |
| `APP.sectionPlane` | `viewer/tools.js:483` *(as `A.`)* | 3 | 39 |
| `APP.sendClashReply` | `viewer/clash_reply.js:183` *(as `A.`)* | 1 | 3 |
| `APP.sendMission` | `viewer/mission_processor.js:332` *(as `A.`)* | 1 | 2 |
| `APP.sendMissions` | `viewer/mission_processor.js:348` *(as `A.`)* | 1 | 2 |
| `APP.sendToHq` | `viewer/issues.js:343` *(as `A.`)* | 1 | 9 |
| `APP.seq` | `erp/ninja_stage.js:260` *(as `A.`)* | 1 | 3 |
| `APP.sessionContext` | — *phantom* | 0 | 1 |
| `APP.setGroundTexture` | `viewer/tools.js:355` *(as `A.`)* | 1 | 3 |
| `APP.setIfcFrame` | `viewer/ifc_export_shared.js:137` *(as `A.`)* | 1 | 3 |
| `APP.setIfcSchemaChoice` | `viewer/ifc_export_shared.js:133` *(as `A.`)* | 1 | 4 |
| `APP.setMarkupColor` | `viewer/sitecam.js:345` *(as `A.`)* | 1 | 2 |
| `APP.setMarkupTool` | `viewer/sitecam.js:337` *(as `A.`)* | 1 | 2 |
| `APP.setOutline` | `viewer/fx_composer.js:111` *(as `A.`)* | 3 | 32 |
| `APP.setSectionAxis` | `viewer/tools.js:532` *(as `A.`)* | 1 | 5 |
| `APP.setWalkAnchor` | `viewer/walk.js:87` *(as `A.`)* | 1 | 21 |
| `APP.shard` | `viewer/main.js:1615` | 1 | 8 |
| `APP.shareProject` | `viewer/scene.js:3602` *(as `A.`)* | 1 | 1 |
| `APP.shareSitePhoto` | `viewer/sitecam.js:483` *(as `A.`)* | 3 | 7 |
| `APP.shareUrl` | `viewer/share.js:294` *(as `A.`)* | 1 | 5 |
| `APP.sheets` | `viewer/panels.js:375` *(as `A.`)* | 1 | 42 |
| `APP.shellPassMs` | — *phantom* | 0 | 1 |
| `APP.showAdvanced` | `erp/idempiere.html:1672` | 2 | 4 |
| `APP.showCommandPalette` | `viewer/scene.js:3199` *(as `A.`)* | 1 | 1 |
| `APP.showDiffSummary` | `viewer/diff.js:293` *(as `A.`)* | 1 | 2 |
| `APP.showEarthworksPanel` | `viewer/earthworks_overlay.js:170` *(as `A.`)* | 1 | 3 |
| `APP.showEgressSanity` | `viewer/rule_checklist.js:852` *(as `A.`)* | 1 | 4 |
| `APP.showInfoPanel` | — *phantom* | 0 | 2 |
| `APP.showQRShare` | `viewer/helpers.js:420` *(as `A.`)* | 1 | 5 |
| `APP.showRoadReport` | `viewer/road_report.js:154` *(as `A.`)* | 1 | 3 |
| `APP.showRoadStandards` | `viewer/road_standards.js:131` *(as `A.`)* | 1 | 9 |
| `APP.showRoadworksPanel` | `viewer/earthworks_overlay.js:185` *(as `A.`)* | 1 | 3 |
| `APP.showRuleChecklist` | `viewer/rule_checklist.js:510` *(as `A.`)* | 1 | 3 |
| `APP.showRuleModeTint` | `viewer/rule_checklist.js:532` *(as `A.`)* | 1 | 9 |
| `APP.showStructuralSanity` | `viewer/rule_checklist.js:812` *(as `A.`)* | 1 | 5 |
| `APP.signpostSheet` | `viewer/go_there.js:623` *(as `A.`)* | 1 | 2 |
| `APP.sim` | — *phantom* | 0 | 1 |
| `APP.simReaders` | `viewer/sim_readers.js:65` *(as `A.`)* | 1 | 2 |
| `APP.siteProgressCompute` | — *phantom* | 0 | 1 |
| `APP.siteProgressLast` | `viewer/site_progress_view.js:116` *(as `A.`)* | 1 | 3 |
| `APP.siteProgressOn` | `viewer/site_progress_view.js:117` *(as `A.`)* | 1 | 1 |
| `APP.siteProgressRefresh` | `viewer/site_progress_view.js:107` *(as `A.`)* | 1 | 3 |
| `APP.siteProgressToggle` | `viewer/site_progress_view.js:102` *(as `A.`)* | 1 | 5 |
| `APP.sky` | — *phantom* | 0 | 10 |
| `APP.slabBeatAt` | `viewer/cpe_slab_beat.js:486` *(as `A.`)* | 1 | 4 |
| `APP.slabBeatBuild` | `viewer/cpe_slab_beat.js:267` *(as `A.`)* | 1 | 9 |
| `APP.slabBeatClock` | `viewer/cpe_slab_beat.js:543` *(as `A.`)* | 1 | 5 |
| `APP.slabBeatCompositeOntoCanvas` | `viewer/cpe_slab_beat.js:517` *(as `A.`)* | 1 | 4 |
| `APP.slabBeatDispose` | `viewer/cpe_slab_beat.js:544` *(as `A.`)* | 1 | 5 |
| `APP.slabBeatLabelStaleCheck` | `viewer/cpe_slab_beat.js:533` *(as `A.`)* | 1 | 3 |
| `APP.slabBeatReport` | `viewer/cpe_slab_beat.js:542` *(as `A.`)* | 1 | 9 |
| `APP.slice` | — *phantom* | 0 | 1 |
| `APP.slotBox` | `viewer/streaming.js:3003` *(as `A.`)* | 1 | 4 |
| `APP.slotGeometry` | `viewer/streaming.js:3008` *(as `A.`)* | 1 | 7 |
| `APP.slotHash` | `viewer/streaming.js:3006` *(as `A.`)* | 1 | 10 |
| `APP.slotView` | `viewer/streaming.js:2994` *(as `A.`)* | 1 | 9 |
| `APP.snapSitePhoto` | `viewer/sitecam.js:205` *(as `A.`)* | 1 | 4 |
| `APP.softStopStillRefine` | `viewer/fx_still_refine.js:1264` *(as `A.`)* | 1 | 5 |
| `APP.sourcedStage` | — *phantom* | 0 | 2 |
| `APP.speedZones` | `viewer/speed_zones.js:644` *(as `A.`)* | 1 | 17 |
| `APP.src` | — *phantom* | 0 | 1 |
| `APP.srcBytes` | — *phantom* | 0 | 2 |
| `APP.stageCinemaPath` | `viewer/fx_cinema_orbit.js:130` *(as `A.`)* | 1 | 2 |
| `APP.stagingTotal` | — *phantom* | 0 | 2 |
| `APP.start` | — *phantom* | 0 | 4 |
| `APP.startCinemaOrbit` | `viewer/fx_cinema_orbit.js:339` *(as `A.`)* | 1 | 8 |
| `APP.startDriveThru` | `viewer/walk.js:459` *(as `A.`)* | 1 | 11 |
| `APP.startFlyTour` | — *phantom* | 0 | 2 |
| `APP.startMaxQ` | — *phantom* | 0 | 2 |
| `APP.startMaxQualityOrbit` | `viewer/maxq_start.js:2707` | 1 | 86 |
| `APP.startNavigation` | `viewer/navigate_engine.js:473` *(as `A.`)* | 1 | 7 |
| `APP.startOfflineDownload` | `viewer/scene.js:3603` *(as `A.`)* | 1 | 3 |
| `APP.startStepDetection` | `viewer/walk.js:417` *(as `A.`)* | 1 | 1 |
| `APP.startStillRefine` | `viewer/fx_still_refine.js:927` *(as `A.`)* | 1 | 58 |
| `APP.startStillSSGIPhase` | `viewer/effects_gi_poc.js:542` *(as `A.`)* | 1 | 3 |
| `APP.startStreaming` | `viewer/streaming.js:347` *(as `A.`)* | 1 | 2 |
| `APP.startWalkGpsTracking` | `viewer/walk.js:318` *(as `A.`)* | 1 | 2 |
| `APP.status` | `viewer/scene.js:486` *(as `A.`)* | 1 | 429 |
| `APP.std` | — *phantom* | 0 | 1 |
| `APP.stillExit` | `viewer/fx_still_refine.js:1358` *(as `A.`)* | 1 | 3 |
| `APP.stopCinemaOrbit` | `viewer/fx_cinema_orbit.js:556` *(as `A.`)* | 1 | 1 |
| `APP.stopDriveThru` | `viewer/walk.js:510` *(as `A.`)* | 1 | 2 |
| `APP.stopNavigation` | `viewer/navigate_engine.js:474` *(as `A.`)* | 1 | 8 |
| `APP.stopStepDetection` | `viewer/walk.js:446` *(as `A.`)* | 1 | 2 |
| `APP.stopStillRefine` | `viewer/fx_still_refine.js:1151` *(as `A.`)* | 1 | 30 |
| `APP.stopStillSSGIPhase` | `viewer/effects_gi_poc.js:563` *(as `A.`)* | 1 | 3 |
| `APP.stopWalkMode` | `viewer/walk.js:374` *(as `A.`)* | 1 | 14 |
| `APP.storeyMeshGroups` | `viewer/panels.js:1015` *(as `A.`)* | 1 | 1 |
| `APP.storeyRevealApplyCut` | `viewer/cpe_storey_reveal.js:2334` *(as `A.`)* | 1 | 7 |
| `APP.storeyRevealApplyVisual` | `viewer/cpe_storey_reveal.js:2424` *(as `A.`)* | 1 | 7 |
| `APP.storeyRevealCaptionAt` | `viewer/cpe_storey_reveal.js:694` *(as `A.`)* | 1 | 7 |
| `APP.storeyRevealCutAt` | `viewer/cpe_storey_reveal.js:1256` *(as `A.`)* | 1 | 2 |
| `APP.storeyRevealList` | `viewer/cpe_storey_reveal.js:304` *(as `A.`)* | 1 | 7 |
| `APP.storeyRevealMode` | `viewer/cpe_storey_reveal.js:2423` *(as `A.`)* | 1 | 1 |
| `APP.storeyRevealStatCardAt` | `viewer/cpe_storey_reveal.js:715` *(as `A.`)* | 1 | 5 |
| `APP.storeyRevealStatsFor` | `viewer/cpe_storey_reveal.js:440` *(as `A.`)* | 1 | 5 |
| `APP.storeyRevealTintFor` | `viewer/cpe_storey_reveal.js:2421` *(as `A.`)* | 1 | 1 |
| `APP.storeyRevealTintRestore` | `viewer/cpe_storey_reveal.js:2422` *(as `A.`)* | 1 | 1 |
| `APP.storeyRevealTintTouched` | `viewer/cpe_storey_reveal.js:899` *(as `A.`)* | 1 | 1 |
| `APP.storeyRevealVisualAt` | `viewer/cpe_storey_reveal.js:633` *(as `A.`)* | 1 | 7 |
| `APP.storeyTakeoff` | `viewer/mission_processor.js:703` *(as `A.`)* | 1 | 1 |
| `APP.streamBuilding` | `viewer/streaming.js:361` *(as `A.`)* | 1 | 52 |
| `APP.streamIdx` | `viewer/city.js:791` *(as `A.`)* | 10 | 66 |
| `APP.streamQueue` | `viewer/city.js:782` *(as `A.`)* | 12 | 94 |
| `APP.streamTick` | `viewer/streaming.js:2894` *(as `A.`)* | 1 | 2 |
| `APP.streamedCount` | `viewer/city.js:825` *(as `A.`)* | 5 | 54 |
| `APP.streaming` | `viewer/city.js:792` *(as `A.`)* | 15 | 291 |
| `APP.sun` | `viewer/scene.js:220` *(as `A.`)* | 1 | 332 |
| `APP.sunClockBoxSize` | `viewer/cpe_sun_compass.js:740` *(as `A.`)* | 1 | 2 |
| `APP.sunClockCompositeOntoCanvas` | `viewer/cpe_sun_compass.js:746` *(as `A.`)* | 1 | 5 |
| `APP.sunClockLastBox` | `viewer/cpe_sun_compass.js:759` *(as `A.`)* | 4 | 6 |
| `APP.sunCompassAt` | `viewer/cpe_sun_compass.js:405` *(as `A.`)* | 1 | 5 |
| `APP.sunCompassBuild` | `viewer/cpe_sun_compass.js:213` *(as `A.`)* | 1 | 5 |
| `APP.sunCompassCompositeOntoCanvas` | `viewer/cpe_sun_compass.js:649` *(as `A.`)* | 1 | 5 |
| `APP.sunCompassDarkReport` | `viewer/cpe_sun_compass.js:833` *(as `A.`)* | 1 | 3 |
| `APP.sunCompassDispose` | `viewer/cpe_sun_compass.js:855` *(as `A.`)* | 1 | 1 |
| `APP.sunCompassInfo` | `viewer/cpe_sun_compass.js:826` *(as `A.`)* | 1 | 14 |
| `APP.sunCompassLabels` | `viewer/cpe_sun_compass.js:551` *(as `A.`)* | 1 | 2 |
| `APP.sunCompassSetDate` | `viewer/cpe_sun_compass.js:63` *(as `A.`)* | 1 | 3 |
| `APP.sunDayOfYear` | `viewer/sun_path.js:46` *(as `A.`)* | 1 | 2 |
| `APP.sunDirectionThree` | `viewer/sun_path.js:196` *(as `A.`)* | 1 | 3 |
| `APP.sunIncidenceDeg` | `viewer/sun_path.js:224` *(as `A.`)* | 1 | 3 |
| `APP.sunInstantAtSolarHour` | `viewer/sun_path.js:175` *(as `A.`)* | 1 | 2 |
| `APP.sunPositionAt` | `viewer/sun_path.js:62` *(as `A.`)* | 1 | 4 |
| `APP.sunReadoutLastBox` | `viewer/cpe_sun_compass.js:695` *(as `A.`)* | 2 | 4 |
| `APP.sunglassOn` | `viewer/tools.js:696` *(as `A.`)* | 2 | 3 |
| `APP.sw` | — *phantom* | 0 | 2 |
| `APP.t` | — *phantom* | 0 | 2 |
| `APP.tagLitNow` | `viewer/tag_lit.js:48` *(as `A.`)* | 1 | 3 |
| `APP.tagLitTick` | `viewer/tag_lit.js:48` *(as `A.`)* | 1 | 4 |
| `APP.tailPanelAt` | `viewer/cpe_resource_panel.js:881` *(as `A.`)* | 1 | 4 |
| `APP.takeSitePhoto` | `viewer/sitecam.js:467` *(as `A.`)* | 1 | 2 |
| `APP.talkAskYesNo` | — *phantom* | 0 | 2 |
| `APP.talkClearYesNo` | — *phantom* | 0 | 2 |
| `APP.talkSay` | — *phantom* | 0 | 17 |
| `APP.three2ifc` | `viewer/scene.js:530` *(as `A.`)* | 1 | 59 |
| `APP.three2ifcDir` | `viewer/scene.js:535` *(as `A.`)* | 1 | 7 |
| `APP.tmCopySnapshotImage` | `viewer/share.js:415` *(as `A.`)* | 1 | 3 |
| `APP.tmCopySnapshotLink` | `viewer/share.js:446` *(as `A.`)* | 1 | 2 |
| `APP.tmFrontierPhase` | `witness/witness_cpe_room_title_collective.js:146` *(as `A.`)* | 3 | 6 |
| `APP.toCell` | `viewer/navigate_grid.js:530` *(as `A.`)* | 1 | 3 |
| `APP.toUpperCase` | — *phantom* | 0 | 3 |
| `APP.toast` | — *phantom* | 0 | 2 |
| `APP.toggleBackground` | `viewer/tools.js:1208` *(as `A.`)* | 1 | 2 |
| `APP.toggleClashMode` | `viewer/measure.js:1977` *(as `A.`)* | 1 | 1 |
| `APP.toggleDisc` | `viewer/panels.js:1055` *(as `A.`)* | 1 | 2 |
| `APP.toggleEarthworksPanel` | `viewer/earthworks_overlay.js:184` *(as `A.`)* | 2 | 4 |
| `APP.toggleFlyAround` | `viewer/tour.js:8` *(as `A.`)* | 1 | 10 |
| `APP.toggleFullscreen` | `viewer/tools.js:654` *(as `A.`)* | 1 | 5 |
| `APP.toggleGIPreview` | `viewer/effects_gi_poc.js:15` *(as `A.`)* | 2 | 13 |
| `APP.toggleGridOverlay` | `viewer/grid_overlay.js:1584` *(as `A.`)* | 1 | 32 |
| `APP.toggleHoverName` | `viewer/hover_name.js:198` *(as `A.`)* | 1 | 14 |
| `APP.toggleIssues` | `viewer/issues.js:268` *(as `A.`)* | 1 | 14 |
| `APP.toggleMeasure` | `viewer/measure.js:1117` *(as `A.`)* | 1 | 8 |
| `APP.toggleNightMode` | `viewer/tools.js:2132` *(as `A.`)* | 1 | 22 |
| `APP.toggleNlp` | `viewer/nlp.js:993` *(as `A.`)* | 1 | 9 |
| `APP.togglePanel` | `viewer/panels.js:808` *(as `A.`)* | 1 | 2 |
| `APP.togglePopulate` | `viewer/fx_props_staffage.js:1624` *(as `A.`)* | 1 | 18 |
| `APP.toggleRoadReport` | `viewer/road_report.js:153` *(as `A.`)* | 1 | 5 |
| `APP.toggleRoadStandards` | `viewer/road_standards.js:127` *(as `A.`)* | 1 | 5 |
| `APP.toggleRoadworksPanel` | `viewer/earthworks_overlay.js:192` *(as `A.`)* | 2 | 4 |
| `APP.toggleSSAO` | `viewer/fx_composer.js:110` *(as `A.`)* | 2 | 8 |
| `APP.toggleSSGIPreview` | `viewer/effects_gi_poc.js:487` *(as `A.`)* | 1 | 7 |
| `APP.toggleSection` | `viewer/tools.js:506` *(as `A.`)* | 1 | 22 |
| `APP.toggleShadow` | `viewer/tools.js:1052` *(as `A.`)* | 1 | 13 |
| `APP.toggleStillRefine` | `viewer/fx_still_refine.js:1279` *(as `A.`)* | 1 | 36 |
| `APP.toggleStillRefineUI` | `viewer/fx_still_refine.js:1359` *(as `A.`)* | 1 | 5 |
| `APP.toggleSunglass` | `viewer/tools.js:699` *(as `A.`)* | 1 | 2 |
| `APP.toggleTheme` | `viewer/grid_overlay.js:1739` *(as `A.`)* | 2 | 4 |
| `APP.toggleVariance` | `viewer/diff.js:413` *(as `A.`)* | 1 | 3 |
| `APP.toggleWalkMode` | `viewer/walk.js:54` *(as `A.`)* | 1 | 8 |
| `APP.toggleWireframe` | `viewer/tools.js:370` *(as `A.`)* | 1 | 1 |
| `APP.toggleXray` | `viewer/tools.js:385` *(as `A.`)* | 1 | 42 |
| `APP.totalElements` | `viewer/city.js:364` *(as `A.`)* | 5 | 16 |
| `APP.tourScrubSpeed` | `viewer/tour.js:362` *(as `A.`)* | 2 | 5 |
| `APP.tourSeek` | `viewer/tour.js:1576` *(as `A.`)* | 1 | 25 |
| `APP.tourSetSpeed` | `viewer/tour.js:1971` *(as `A.`)* | 1 | 5 |
| `APP.tourStepBeat` | `viewer/tour.js:1611` *(as `A.`)* | 1 | 7 |
| `APP.tourTogglePause` | `viewer/tour.js:1962` *(as `A.`)* | 1 | 12 |
| `APP.undoMarkup` | `viewer/sitecam.js:354` *(as `A.`)* | 1 | 2 |
| `APP.updateAmbience` | `viewer/tools.js:796` *(as `A.`)* | 1 | 8 |
| `APP.updateHUD` | `viewer/panels.js:1255` *(as `A.`)* | 1 | 7 |
| `APP.updateHash` | `viewer/streaming.js:4800` *(as `A.`)* | 1 | 2 |
| `APP.updateLighting` | `viewer/tools.js:1016` *(as `A.`)* | 1 | 2 |
| `APP.updateMeasureLabels` | `viewer/measure.js:1679` *(as `A.`)* | 1 | 2 |
| `APP.updateSectionPlane` | `viewer/tools.js:595` *(as `A.`)* | 1 | 5 |
| `APP.updateSky` | `viewer/scene.js:277` *(as `A.`)* | 1 | 20 |
| `APP.v` | — *phantom* | 0 | 2 |
| `APP.vacuous` | — *phantom* | 0 | 2 |
| `APP.verifyRequest` | `viewer/mission_processor.js:471` *(as `A.`)* | 1 | 3 |
| `APP.viewer` | — *phantom* | 0 | 2 |
| `APP.waitSaid` | — *phantom* | 0 | 11 |
| `APP.walkActionIdx` | `viewer/picking.js:82` *(as `A.`)* | 9 | 44 |
| `APP.walkActionT` | `viewer/picking.js:83` *(as `A.`)* | 11 | 15 |
| `APP.walkActions` | `viewer/picking.js:81` *(as `A.`)* | 6 | 68 |
| `APP.walkAnchorGPS` | `viewer/picking.js:48` *(as `A.`)* | 3 | 12 |
| `APP.walkAnchorIFC` | `viewer/picking.js:49` *(as `A.`)* | 3 | 17 |
| `APP.walkBlueDot` | `viewer/picking.js:50` *(as `A.`)* | 2 | 6 |
| `APP.walkCompassReadings` | `viewer/walk.js:11` *(as `A.`)* | 2 | 2 |
| `APP.walkCurrentRoom` | `viewer/picking.js:60` *(as `A.`)* | 1 | 1 |
| `APP.walkGpsFollowCam` | `viewer/picking.js:53` *(as `A.`)* | 3 | 3 |
| `APP.walkGpsWatchId` | `viewer/picking.js:51` *(as `A.`)* | 3 | 7 |
| `APP.walkLastAccelZ` | `viewer/walk.js:21` *(as `A.`)* | 2 | 3 |
| `APP.walkLastTime` | `viewer/picking.js:61` *(as `A.`)* | 9 | 11 |
| `APP.walkLiveTilt` | `viewer/walk.js:13` *(as `A.`)* | 1 | 1 |
| `APP.walkLockedHeading` | `viewer/walk.js:12` *(as `A.`)* | 2 | 2 |
| `APP.walkMode` | `viewer/picking.js:46` *(as `A.`)* | 13 | 39 |
| `APP.walkModeActive` | `viewer/navigate_engine.js:145` *(as `A.`)* | 8 | 108 |
| `APP.walkModeGpsTick` | `viewer/walk.js:369` *(as `A.`)* | 1 | 2 |
| `APP.walkOrbitAngle` | `viewer/picking.js:85` *(as `A.`)* | 3 | 3 |
| `APP.walkOrientTick` | `viewer/walk.js:17` *(as `A.`)* | 2 | 6 |
| `APP.walkOrientationHandler` | `viewer/walk.js:14` *(as `A.`)* | 3 | 7 |
| `APP.walkPanAngle` | `viewer/picking.js:84` *(as `A.`)* | 7 | 7 |
| `APP.walkPath` | `viewer/picking.js:56` *(as `A.`)* | 2 | 2 |
| `APP.walkRecalibrate` | `viewer/walk.js:70` *(as `A.`)* | 1 | 6 |
| `APP.walkSpeed` | — *phantom* | 0 | 3 |
| `APP.walkSpeedMult` | `viewer/picking.js:59` *(as `A.`)* | 3 | 7 |
| `APP.walkStepCooldown` | `viewer/walk.js:22` *(as `A.`)* | 2 | 3 |
| `APP.walkStepCount` | `viewer/walk.js:23` *(as `A.`)* | 15 | 38 |
| `APP.walkStepHandler` | `viewer/walk.js:20` *(as `A.`)* | 3 | 7 |
| `APP.walkStoreyLevels` | `viewer/picking.js:52` *(as `A.`)* | 3 | 53 |
| `APP.walkT` | `viewer/picking.js:57` *(as `A.`)* | 1 | 1 |
| `APP.walkThereAnchor` | `viewer/go_there.js:661` *(as `A.`)* | 1 | 7 |
| `APP.walkTick` | `viewer/tour.js:1658` *(as `A.`)* | 1 | 6 |
| `APP.walkTotalLen` | `viewer/picking.js:58` *(as `A.`)* | 1 | 1 |
| `APP.wallFaceNormalsThree` | `viewer/sun_path.js:242` *(as `A.`)* | 1 | 2 |
| `APP.wallXrayActive` | `viewer/picking.js:54` *(as `A.`)* | 3 | 4 |
| `APP.wallXrayMepHighlights` | `viewer/picking.js:62` *(as `A.`)* | 2 | 4 |
| `APP.wallXrayOriginals` | `viewer/picking.js:55` *(as `A.`)* | 2 | 5 |
| `APP.whatsHere` | `viewer/whats_here.js:101` *(as `A.`)* | 1 | 6 |
| `APP.win` | — *phantom* | 0 | 3 |
| `APP.wing2dClose` | `viewer/wing_2d.js:326` *(as `A.`)* | 1 | 1 |
| `APP.wing2dExport` | `viewer/wing_2d.js:231` *(as `A.`)* | 1 | 5 |
| `APP.wing2dSet` | `viewer/wing_2d.js:324` *(as `A.`)* | 1 | 8 |
| `APP.wing2dState` | `viewer/wing_2d.js:325` *(as `A.`)* | 1 | 29 |
| `APP.wireOn` | `viewer/tools.js:369` *(as `A.`)* | 2 | 7 |
| `APP.wlog` | `viewer/picking.js:89` *(as `A.`)* | 1 | 26 |
| `APP.x0` | — *phantom* | 0 | 1 |
| `APP.x1` | — *phantom* | 0 | 1 |
| `APP.xml` | — *phantom* | 0 | 2 |
| `APP.xrayOn` | `viewer/tools.js:384` *(as `A.`)* | 4 | 65 |
| `APP.y0` | — *phantom* | 0 | 1 |
| `APP.y1` | — *phantom* | 0 | 1 |
| `APP.zoomToGuid` | `viewer/diff.js:187` *(as `A.`)* | 1 | 27 |
| `APP.zoomToGuids` | `viewer/diff.js:241` *(as `A.`)* | 1 | 3 |
| `APP.zzPlantedField` | `scripts/tests/witness_code_dict_state.js:82` *(as `A.`)* | 1 | 2 |
