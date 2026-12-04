// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — sql_doctor.mjs: the SQL Doctor System Admin process (bim-compiler prompts/SQL_DOCTOR.md §D9.1 + §D10.4 S2). READ THE LOG: §DOCTOR lines; the exit code is not the evidence.
// WHAT IT STAGES (DICTIONARY DATA + one process class; the host has no code for it - AD-LAYER LAW §6): AD_Process 9550001 "SQL Doctor" (class org.kernel.doctor.SQLDoctor, hot chunk
//   sql_doctor_process.mjs) that runs the doctor's invariant checks (sql/doctor/checks.js, the ONE implementation, also run by node witnesses) over the books the user sees and answers as a
//   process log: one line per finding "[CHECK-ID] detail" whose AD_Table_ID + Record_ID is the zoom link (legacy AD_PInstance_Log), plus the legacy source and the ERP process a repair goes
//   through. THE PROCESS NEVER WRITES: no op is committed (W-SQL-DOCTOR-PLUGIN asserts ops=0). Three AD_Process_Para: Check (ids, empty = all), As-Of date (the doctor never reads the
//   clock; DOC-STUCK is skipped, and said, without it), Stuck days. A menu leaf next to Sequence Check (General Rules); access for the System users and the GardenWorld Admin ONLY (owner 2026-12-03, §D10.17: parity debugging, never new clients).
//   Installed STOPPED (builtins.json installOnly): the System Administrator starts it. Stop removes every row and the class.
// Id band 9550001-9550999 (no seed row, no other bundle).
const NOW = '2026-12-03 00:00:00';
const STD = { ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100, entitytype: 'U' };
// ACCESS (owner 2026-12-03, bim-compiler prompts/SQL_DOCTOR.md §D10.17): the doctor is a code-and-data-relationship tool, so ONLY the System users (SuperUser, System: roles 0 and 1000000, both 'System Administrator') and the GardenWorld
//   reference client's admin (role 102, client 11) for parity debugging; NEVER a client born later. EXPLICIT rows: an explicit row beyond role 0 makes the host's role-access pass (plugin_registry.js §PLUGIN-ROLE-ACCESS) add nothing.
const P_ID = 9550001, M_PROC = 9550001, TREE = 10, PARENT = 155, ROLES = [[0, 0], [1000000, 0], [102, 11]];   // [role, client of the access row]
// BLAME (bim-compiler prompts/SQL_DOCTOR.md §D11.18 2): a second process, "which transaction made this finding?", offered as a follow-up on each finding line of the doctor's log (and as a menu leaf).
const B_ID = 9550002, M_BLAME = 9550002, V_ID = 9550003, M_PROVE = 9550003, I_ID = 9550004;   // INSPECT (§D12.3 P4): a follow-up on a RUNTIME line of the Checkup (no menu leaf: it needs a runtime record)   // PROVE (§D11.21): re-derive the culprit save with the code running now, on copies

const proc = Object.assign({ ad_process_id: P_ID, value: 'SQL_Doctor', name: 'SQL Doctor',
  description: 'Read-only check of the books against the rules the ERP itself keeps (totals, ledger balance, posted flags, sequences, duplicates, stuck documents, import errors). Never writes.',
  help: 'Runs the doctor\'s invariant checks over the books you see now. Each finding is a line of the process log: [CHECK-ID] what is wrong, with the record to open, then where the rule comes from in the legacy source and which ERP process repairs it. A check that had nothing to look at says so (inconclusive), it is never counted clean. DOC-STUCK needs the As-Of date: the doctor never reads the clock. Nothing is changed.',
  accesslevel: '4', isreport: 'N', isdirectprint: 'N', classname: 'org.kernel.doctor.SQLDoctor', statistic_count: 0, statistic_seconds: 0, isbetafunctionality: 'N',
  isserverprocess: 'N', showhelp: 'Y', allowmultipleexecution: 'N' }, STD);
const blameProc = Object.assign({}, proc, { ad_process_id: B_ID, value: 'SQL_Doctor_Blame', name: 'SQL Doctor Blame', classname: 'org.kernel.doctor.SQLDoctorBlame',
  description: 'Which transaction made a doctor finding? Replays the recorded transactions on a copy and names the first one after which the finding appears. Never writes.',
  help: 'Give the check and the record of a finding (the Blame link on a SQL Doctor finding fills them in). The books are rebuilt on a COPY from the starting books, transaction by transaction, and bisected: the answer is the first transaction after which the check names that record, with who, when and what it changed. When the finding was already in the starting books, is not in the books you see, or the recorded history does not rebuild them, the answer says so (inconclusive) and names no transaction. Nothing is changed.' });
const proveProc = Object.assign({}, proc, { ad_process_id: V_ID, value: 'SQL_Doctor_Prove', name: 'SQL Doctor Prove', classname: 'org.kernel.doctor.SQLDoctorProve',
  description: 'Is a doctor finding fixed by the code running now? Re-derives the transaction that made it, on a copy, and runs the doctor again. Never writes.',
  help: 'Give the check, the record and the transaction number (the Prove link on a Blame answer fills them in). The books just before that transaction are rebuilt on a COPY, the save is run again with the code the page runs NOW (after a fix in VS Code and a reload), and the doctor runs on the result. OK means the finding is gone and no new finding appeared; the answer shows what the code changed. A transaction that is not a window save (its input is not recorded) is inconclusive. Nothing is changed.' });
const inspectProc = Object.assign({}, proc, { ad_process_id: I_ID, value: 'SQL_Doctor_Inspect', name: 'SQL Doctor Inspect', classname: 'org.kernel.doctor.SQLDoctorInspect',
  description: 'What did the code read before a runtime warning or error? Lists the statements the SQL lens recorded for that action and marks the reads that returned no row. Never writes.',
  help: 'Offered on each Runtime line of the SQL Doctor checkup. Needs the SQL lens (developer overlay) to have been on when the action ran; otherwise it says so. The reads that returned no row come first, ranked by how much of the failing code path they share.' });
// [id, name, columnname, seq, ref, mandatory, length, default]
const PARA = [[9550011, 'Checks (ids, blank = all)', 'Check', 10, 10, 'N', 500, null], [9550012, 'As-Of date (for stuck documents)', 'AsOfDate', 20, 15, 'N', 10, null],
  [9550013, 'Stuck after (days)', 'StuckDays', 30, 11, 'N', 10, '30'],
  [9550021, 'Check (one id)', 'Check', 10, 10, 'Y', 60, null, B_ID], [9550022, 'Table', 'TableName', 20, 10, 'Y', 60, null, B_ID], [9550023, 'Record key', 'RecordKey', 30, 10, 'Y', 60, null, B_ID],
  [9550024, 'Column', 'ColumnName', 40, 10, 'N', 60, null, B_ID], [9550025, 'As-Of date (for stuck documents)', 'AsOfDate', 50, 15, 'N', 10, null, B_ID],
  [9550031, 'Check (one id)', 'Check', 10, 10, 'Y', 60, null, V_ID], [9550032, 'Table', 'TableName', 20, 10, 'Y', 60, null, V_ID], [9550033, 'Record key', 'RecordKey', 30, 10, 'Y', 60, null, V_ID],
  [9550034, 'Column', 'ColumnName', 40, 10, 'N', 60, null, V_ID], [9550035, 'Transaction', 'TxnNo', 50, 11, 'Y', 10, null, V_ID], [9550036, 'As-Of date (for stuck documents)', 'AsOfDate', 60, 15, 'N', 10, null, V_ID],
  [9550041, 'Runtime record', 'RecordNo', 10, 11, 'Y', 10, null, I_ID]]
  .map((r) => Object.assign({ ad_process_para_id: r[0], ad_process_id: r[8] || P_ID, name: r[1], columnname: r[2], seqno: r[3], ad_reference_id: r[4], ad_val_rule_id: null, ismandatory: r[5], fieldlength: r[6],
    iscentrallymaintained: 'N', isrange: 'N', defaultvalue: r[7] }, STD));
const access = (id, role, client) => { const r = Object.assign({ ad_role_id: role, isreadwrite: 'Y', ad_process_id: id, ad_process_access_uu: (id === P_ID ? 'sql-doctor-process-' : id === B_ID ? 'sql-doctor-blame-' : id === I_ID ? 'sql-doctor-inspect-' : 'sql-doctor-prove-') + role }, STD); r.ad_client_id = client; delete r.entitytype; return r; };
const menu = Object.assign({ ad_menu_id: M_PROC, name: 'SQL Doctor', description: 'Read-only check of the books against the rules the ERP keeps', issummary: 'N', issotrx: 'Y', isreadonly: 'N',
  action: 'P', ad_process_id: P_ID, iscentrallymaintained: 'Y' }, STD);
const node = { ad_tree_id: TREE, node_id: M_PROC, parent_id: PARENT, seqno: 31, ad_client_id: 0, ad_org_id: 0, isactive: 'Y', created: NOW, createdby: 100, updated: NOW, updatedby: 100 };
const menuB = Object.assign({}, menu, { ad_menu_id: M_BLAME, name: 'SQL Doctor Blame', description: 'Which transaction made a doctor finding (read-only)', ad_process_id: B_ID });
const nodeB = Object.assign({}, node, { node_id: M_BLAME, seqno: 32 });
const menuV = Object.assign({}, menu, { ad_menu_id: M_PROVE, name: 'SQL Doctor Prove', description: 'Is a doctor finding fixed by the code running now (read-only)', ad_process_id: V_ID });
const nodeV = Object.assign({}, node, { node_id: M_PROVE, seqno: 33 });

export const manifest = {
  id: 'org.kernel.doctor',
  name: 'SQL Doctor (read-only System Admin process)',
  version: '1.0.0',
  engineVersion: '>=0.9.0',
  requires: {},
  chunks: { hot: ['./sql_doctor_process.mjs'] },
  dictionary: [
    { table: 'ad_process', idCol: 'ad_process_id', rows: [proc, blameProc, proveProc, inspectProc] },
    { table: 'ad_process_para', idCol: 'ad_process_para_id', rows: PARA },
    { table: 'ad_menu', idCol: 'ad_menu_id', rows: [menu, menuB, menuV] },
    { table: 'ad_treenodemm', idCol: 'node_id', rows: [node, nodeB, nodeV] },
    { table: 'ad_process_access', idCol: 'ad_process_access_uu', rows: ROLES.map((r) => access(P_ID, r[0], r[1])).concat(ROLES.map((r) => access(B_ID, r[0], r[1]))).concat(ROLES.map((r) => access(V_ID, r[0], r[1]))).concat(ROLES.map((r) => access(I_ID, r[0], r[1]))) }
  ]
};

export async function activate() { console.log('§DOCTOR-PLUGIN start process=' + P_ID + ',' + B_ID + ',' + V_ID + ',' + I_ID + ' class=' + proc.classname + ' roles=' + ROLES.map((r) => r[0]).join('/') + ' (dictionary staged by the host, refcounted)'); }
export async function deactivate() { console.log('§DOCTOR-PLUGIN stop process=' + P_ID); }
