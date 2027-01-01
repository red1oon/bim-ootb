-- CAPEX-WS-WORK (bim-ootb prompts/CAPEX_DASHBOARD.md §WORK-RECEIVED): what the dashboard needs to show the work received on purchase orders: a read-only web-service type QueryCOrderLine, and four more OUTPUT fields on
-- QueryCProjectLine (the road from an order line to its phase). A type or a field that is there already is kept: only what is missing is added (the pilot's bridge registered a QueryCOrderLine of its own).
-- Own folder (W-WS-MIG demands the site folder hold ONE all-plain-INSERT script). Same convention as 202611121700_CAPEX-WS-CHAIN.sql: role 102, Filter Constant 1=1, ids from the sequences, columns found by NAME.
-- NOT YET RUN on a server (written 2027-01-01). After applying: restart the server (WS types are cached).
-- Restore: delete the WS_WebServiceFieldOutput rows of C_ProjectPhase_ID, M_Product_ID, Description, C_OrderPO_ID of QueryCProjectLine; for QueryCOrderLine, if this script made it, its FieldOutput / Para / TypeAccess rows, then the type; restart.
DO $$
DECLARE
  spec text[][] := ARRAY[['QueryCOrderLine','C_OrderLine','C_OrderLine_ID,C_Order_ID,M_Product_ID,Description,QtyDelivered,PriceActual,LineNetAmt'],['QueryCProjectLine','C_ProjectLine','C_ProjectPhase_ID,M_Product_ID,Description,C_OrderPO_ID']];
  i int; n int := 0; v text; tn text; c text; t numeric; tab numeric; cid numeric; wsid numeric; mid numeric;
BEGIN
  SELECT WS_WebService_ID INTO wsid FROM WS_WebService WHERE Value='ModelADService';
  SELECT WS_WebServiceMethod_ID INTO mid FROM WS_WebServiceMethod WHERE Value='queryData' AND WS_WebService_ID=wsid;
  FOR i IN 1..array_length(spec,1) LOOP
    v := spec[i][1]; tn := spec[i][2];
    SELECT AD_Table_ID INTO tab FROM AD_Table WHERE TableName=tn;
    SELECT WS_WebServiceType_ID INTO t FROM WS_WebServiceType WHERE Value=v;
    IF t IS NULL AND v='QueryCProjectLine' THEN RAISE EXCEPTION '% is not registered: apply 202611042300_CAPEX-WS-READ.sql first', v; END IF;
    IF t IS NULL THEN
      t := nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebServiceType'),'N');
      INSERT INTO WS_WebServiceType (AD_Client_ID,AD_Org_ID,AD_Table_ID,Created,CreatedBy,Description,IsActive,Name,Updated,UpdatedBy,Value,WS_WebService_ID,WS_WebServiceMethod_ID,WS_WebServiceType_ID,WS_WebServiceType_UU)
        VALUES (0,0,tab,now(),100,'CAPEX dashboard: read '||tn,'Y',v,now(),100,v,wsid,mid,t,generate_uuid());
      INSERT INTO WS_WebServiceTypeAccess (AD_Client_ID,AD_Org_ID,AD_Role_ID,Created,CreatedBy,IsActive,IsReadWrite,Updated,UpdatedBy,WS_WebServiceType_ID,WS_WebServiceTypeAccess_UU) VALUES (11,0,102,now(),100,'Y','N',now(),100,t,generate_uuid());
      INSERT INTO WS_WebService_Para (AD_Client_ID,AD_Org_ID,ConstantValue,Created,CreatedBy,IsActive,ParameterName,ParameterType,Updated,UpdatedBy,WS_WebService_Para_ID,WS_WebServiceType_ID,WS_WebService_Para_UU) VALUES (0,0,tn,now(),100,'Y','TableName','C',now(),100,nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebService_Para'),'N'),t,generate_uuid());
      INSERT INTO WS_WebService_Para (AD_Client_ID,AD_Org_ID,ConstantValue,Created,CreatedBy,IsActive,ParameterName,ParameterType,Updated,UpdatedBy,WS_WebService_Para_ID,WS_WebServiceType_ID,WS_WebService_Para_UU) VALUES (0,0,'Read',now(),100,'Y','Action','C',now(),100,nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebService_Para'),'N'),t,generate_uuid());
      INSERT INTO WS_WebService_Para (AD_Client_ID,AD_Org_ID,Created,CreatedBy,IsActive,ParameterName,ParameterType,Updated,UpdatedBy,WS_WebService_Para_ID,WS_WebServiceType_ID,WS_WebService_Para_UU) VALUES (0,0,now(),100,'Y','RecordID','F',now(),100,nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebService_Para'),'N'),t,generate_uuid());
      INSERT INTO WS_WebService_Para (AD_Client_ID,AD_Org_ID,ConstantValue,Created,CreatedBy,IsActive,ParameterName,ParameterType,Updated,UpdatedBy,WS_WebService_Para_ID,WS_WebServiceType_ID,WS_WebService_Para_UU) VALUES (0,0,'1=1',now(),100,'Y','Filter','C',now(),100,nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebService_Para'),'N'),t,generate_uuid());
    END IF;
    FOREACH c IN ARRAY string_to_array(spec[i][3], ',') LOOP
      SELECT AD_Column_ID INTO cid FROM AD_Column WHERE AD_Table_ID=tab AND ColumnName=c;
      IF cid IS NULL THEN RAISE EXCEPTION '% has no column %', tn, c; END IF;
      IF NOT EXISTS (SELECT 1 FROM WS_WebServiceFieldOutput WHERE WS_WebServiceType_ID=t AND AD_Column_ID=cid) THEN
        INSERT INTO WS_WebServiceFieldOutput (AD_Client_ID,AD_Column_ID,AD_Org_ID,Created,CreatedBy,IsActive,Updated,UpdatedBy,WS_WebServiceFieldOutput_ID,WS_WebServiceType_ID,WS_WebServiceFieldOutput_UU) VALUES (0,cid,0,now(),100,'Y',now(),100,nextidfunc((SELECT AD_Sequence_ID::integer FROM AD_Sequence WHERE Name='WS_WebServiceFieldOutput'),'N'),t,generate_uuid()); n := n + 1;
      END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'output fields added: %', n;
  PERFORM register_migration_script('202701011810_CAPEX-WS-WORK.sql');
END $$;
