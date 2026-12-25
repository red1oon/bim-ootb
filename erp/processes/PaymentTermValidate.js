// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// processes/PaymentTermValidate.js — org.compiere.process.PaymentTermValidate (org.adempiere.base.process/src/org/compiere/process/PaymentTermValidate.java), AD_Process 243, the payment term's
//   Validate button. bim-compiler prompts/SQLiteIDEMPIERE.md §G14 — Witness: W-PAYTERM-VALID.
(function (global) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports, P = NODE ? require('../ad_process.js') : global.AdProcess;
  P.defineProcess('org.compiere.process.PaymentTermValidate', function (SvrProcess, X) {
    function PaymentTermValidate() { SvrProcess.call(this); }
    PaymentTermValidate.prototype = Object.create(SvrProcess.prototype);
    PaymentTermValidate.prototype.prepare = function () {                             // :36-47
      this.getParameter().forEach(function (p) { if (p.getParameter() != null) X.A.RUNTIME.log('§PROC-UNKNOWN-PARA PaymentTermValidate ' + p.getParameterName()); });
    };
    PaymentTermValidate.prototype.doIt = function () {                                // :54-66 validate, saveEx, then OK or the unbalanced message as a refusal
      var MM = NODE ? require('../model_master.js') : global.ModelMaster, check = MM.paymentTermValidate(this.get_TrxName(), this.getRecord_ID());
      if (check.valid) return X.A.Msg.parseTranslation(this.getCtx(), check.message);
      throw X.A.AdempiereException(X.A.Msg.parseTranslation(this.getCtx(), check.message));
    };
    return PaymentTermValidate;
  });
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
