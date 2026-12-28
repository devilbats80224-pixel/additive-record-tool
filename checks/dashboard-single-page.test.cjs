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
 assert.match(html,/id="backup-data-management"/u);assert.match(html,/id="data-management-action"/u);
});
