const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('one work page has one edit entry and current machine master actions',()=>{
 assert.doesNotMatch(html,/<button[^>]+data-tab="settings"/u,'settings must not be a separate destination');
 assert.doesNotMatch(html,/id="dashboard-edit-mode-toggle"/u,'duplicate top edit entry');
 assert.equal((html.match(/id="dashboard-floating-edit-toggle"/gu)||[]).length,1);
 assert.doesNotMatch(html,/data-action="(?:save|cancel)-machine-template-inline"/u,'duplicate per-table controls');
 assert.match(html,/data-action="add-dashboard-machine"/u);assert.match(html,/button\('add-dashboard-additive'/u);
});
test('template source categories and explicit chemical mappings are not guessed',()=>{
 assert.match(html,/<optgroup label="內建模板"/u);assert.match(html,/<optgroup label="複製既有機台表設定"/u);
 assert.match(html,/function openDashboardTemplatePreview\(/u);assert.match(html,/data-template-additive-key/u);
 assert.match(html,/不複製.*紀錄/u);assert.match(html,/__new_dashboard_additive__/u);
});

test('only contextual management and explicitly chosen photo template expand',()=>{assert.match(html,/button\('manage-dashboard-machine'/u);assert.doesNotMatch(html,/button\('edit-dashboard-additive'/u);assert.match(html,/id="dashboard-roi-controls" class="roi-grid is-hidden"/u);assert.match(html,/function openDashboardRoi\(/u);assert.match(html,/function setDashboardRoiControls\(/u);assert.match(html,/position: sticky;[\s\S]*?dashboard-work-actions/u);});
test('export/backup/import use one clear action per purpose, preserve all options',()=>{
 assert.match(html,/id="report-export-format"/u);assert.match(html,/id="backup-export-scope"/u);
 assert.doesNotMatch(html,/id="(?:export-xlsx-full-btn|export-csv-btn|export-json-today-btn|export-json-7days-btn|export-json-all-btn)"/u);
 assert.doesNotMatch(html,/id="(?:backup-data-management|data-management-action|open-data-management-btn)"/u);assert.match(html,/id="reset-local-workspace-btn"/u);assert.match(html,/id="local-reset-dialog"/u);
});
test('backup date ranges use the browser local calendar for UTC stored timestamps',()=>{
 const oldTZ=process.env.TZ;process.env.TZ='Asia/Taipei';try{
  const extract=name=>{const start=html.indexOf('  function '+name+'('),end=html.indexOf('\n  function ',start+2);assert(start>=0&&end>start);return html.slice(start,end);};
  const within=new Function(extract('localDateInputValue')+'\n'+extract('dateOnly')+'\n'+extract('isDateWithinRange')+'\nreturn isDateWithinRange;')();
  assert.equal(within('2026-12-28T20:00:00.000Z','2026-12-29','2026-12-29'),true,'UTC evening is today on Taipei calendar');
  assert.equal(within('2026-12-28T15:59:59.000Z','2026-12-29','2026-12-29'),false);
  assert.equal(within('2026-12-29','2026-12-29','2026-12-29'),true);
  process.env.TZ='America/Los_Angeles';
  assert.equal(within('2026-12-29T07:59:59.000Z','2026-12-29','2026-12-29'),false,'prior local day must not be included');
  assert.equal(within('2026-12-29T08:00:00.000Z','2026-12-29','2026-12-29'),true,'exact local midnight is included');
  assert.equal(within('2026-12-29','2026-12-29','2026-12-29'),true);
 }finally{if(oldTZ===undefined)delete process.env.TZ;else process.env.TZ=oldTZ;}
});
