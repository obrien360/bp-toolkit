/**
 * test_targets.js - Unit & Regression Tests for Energy Targets (targets_module.js)
 * Run with: node test_targets.js
 */
const assert = require('assert');
const TargetsModule = require('./targets_module.js');

function approx(actual, expected, tol = 1e-3, label = '') {
  assert(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected} ± ${tol}, got ${actual}`
  );
}

console.log('Running Energy Targets unit tests...');

// 1. Weighted BPF
{
  const w1 = TargetsModule.computeWeightedBpf(
    { 'Multifamily': 80000, 'Office': 20000 },
    'wsec_2021'
  );
  // (80000*0.51 + 20000*0.44)/100000 = 0.496
  approx(w1.bpfReg, 0.496, 1e-6, 'Weighted reg BPF (2021 WSEC)');
  // (80000*0.59 + 20000*0.58)/100000 = 0.588
  approx(w1.bpfSite, 0.588, 1e-6, 'Weighted site BPF (2021 WSEC)');

  const wLeed = TargetsModule.computeWeightedBpf(
    { 'Multifamily': 60000, 'Retail': 40000 },
    'leed_v41',
    '4C'
  );
  // 4C: Multifamily 0.74, Retail 0.54 => 0.6*0.74 + 0.4*0.54 = 0.66
  approx(wLeed.bpfSingle, 0.66, 1e-6, 'Weighted LEED v4.1 BPF (CZ 4C)');

  const wV40 = TargetsModule.computeWeightedBpf({ 'Multifamily': 50000 }, 'leed_v40');
  assert.strictEqual(wV40.bpfReg, null);
  assert.strictEqual(wV40.bpfSingle, null);
}

// 2. Regression case (spreadsheet values):
// 2021 WSEC, 130,200 ft² all Multifamily, DHW factor 1.00, PV 65,100 kWh/yr, unregulated savings not claimed.
// Expected: BBP 6,940 MBtu; regulated Target 4,054 MBtu; PCIt 0.584; PCI 0.507; total site ratio 0.475 vs. target 0.590.
{
  // Construct end-uses matching:
  // BBP = 6,940 MBtu, BBUE = 1,050 MBtu, BBRE = 5,890 MBtu => Target = 1,050 + 0.51*5,890 = 4,053.9 MBtu (~4,054 MBtu), PCIt = 4053.9/6940 = 0.5841
  // PBP = 3,518.58 MBtu => PCI = 3518.58/6940 = 0.507
  // PV = 65,100 kWh * 3.412 kBtu/kWh = 222.1212 MBtu => Net = 3518.58 - 222.1212 = 3296.4588 MBtu => 3296.4588/6940 = 0.47499 (~0.475)
  const regAnalysis = TargetsModule.computeTargetAnalysis({
    standardId: 'wsec_2021',
    netConditionedArea: 130200,
    areaBreakdown: { 'Multifamily': 130200 },
    dhwFactor: 1.0,
    pvWattsPerSqFt: 0.5,
    pvKwhPerKwYr: 1000,
    claimUnregulatedSavings: false,
    endUses: [
      {
        raw: 'Space Heating',
        label: 'Space Heating',
        baseElecKwh: 0,
        baseGasTherm: 58900, // 5,890 MBtu
        propElecKwh: 0,
        propGasTherm: 24685.8 // 2,468.58 MBtu
      },
      {
        raw: 'Receptacle Equipment',
        label: 'Receptacle Equipment',
        baseElecKwh: 0,
        baseGasTherm: 10500, // 1,050 MBtu unregulated
        propElecKwh: 0,
        propGasTherm: 8000 // modeled lower, but unclaimed => set equal to baseline 1,050 MBtu
      }
    ]
  });

  approx(regAnalysis.pv.kwh, 65100, 1e-3, 'Regression PV kWh');
  approx(regAnalysis.c407.bbp / 1000, 6940, 0.5, 'Regression BBP MBtu');
  approx(regAnalysis.c407.regCheck.targetKbtu / 1000, 4054, 0.5, 'Regression Regulated Target MBtu');
  approx(regAnalysis.c407.regCheck.pcit, 0.584, 0.001, 'Regression PCIt');
  approx(regAnalysis.c407.regCheck.pci, 0.507, 0.001, 'Regression PCI');
  approx(regAnalysis.c407.siteCheck.ratio, 0.475, 0.001, 'Regression Total Site Ratio');
  approx(regAnalysis.c407.siteCheck.bpfSite, 0.590, 0.001, 'Regression Total Site Target');
  assert.strictEqual(regAnalysis.c407.regCheck.pass, true, 'Regression Check 1 passes');
  assert.strictEqual(regAnalysis.c407.siteCheck.pass, true, 'Regression Check 2 passes');
}

// 3. DHW Factor & Unregulated Toggle
{
  const baseUses = [
    { raw: 'Service Water Heating', label: 'Service Water Heating', baseElecKwh: 100000, baseGasTherm: 0, propElecKwh: 100000, propGasTherm: 0 },
    { raw: 'Receptacle Equipment', label: 'Receptacle Equipment', baseElecKwh: 50000, baseGasTherm: 0, propElecKwh: 30000, propGasTherm: 0 }
  ];

  const offRes = TargetsModule.computeTargetAnalysis({
    standardId: 'wsec_2024',
    netConditionedArea: 50000,
    areaBreakdown: { 'Multifamily': 50000 },
    dhwFactor: 0.4,
    claimUnregulatedSavings: false,
    endUses: baseUses
  });
  const dhwRow = offRes.rows.find(r => r.raw === 'Service Water Heating');
  const recRow = offRes.rows.find(r => r.raw === 'Receptacle Equipment');
  approx(dhwRow.propElecKwh, 40000, 1e-6, 'DHW factor 0.4 applied');
  assert.strictEqual(dhwRow.isDhwAdjusted, true);
  approx(recRow.propElecKwh, 50000, 1e-6, 'Unregulated off => equals baseline');

  const onRes = TargetsModule.computeTargetAnalysis({
    standardId: 'wsec_2024',
    netConditionedArea: 50000,
    areaBreakdown: { 'Multifamily': 50000 },
    dhwFactor: 0.4,
    claimUnregulatedSavings: true,
    endUses: baseUses
  });
  const recRowOn = onRes.rows.find(r => r.raw === 'Receptacle Equipment');
  approx(recRowOn.propElecKwh, 30000, 1e-6, 'Unregulated on => uses modeled value');
}

// 4. LEED v4.1 (without and with 5% PV cap) + GHG emissions
{
  const endUses = [
    { raw: 'Interior Lighting', label: 'Interior Lighting', baseElecKwh: 100000, baseGasTherm: 0, propElecKwh: 60000, propGasTherm: 0 },
    { raw: 'Receptacle Equipment', label: 'Receptacle Equipment', baseElecKwh: 20000, baseGasTherm: 0, propElecKwh: 20000, propGasTherm: 0 }
  ];

  // Without 5% PV cap (PV = 2000 kWh / 120000 kWh = 1.67% <= 5%)
  const noCap = TargetsModule.computeTargetAnalysis({
    standardId: 'leed_v41',
    climateZone: '4C',
    netConditionedArea: 10000,
    areaBreakdown: { 'Office': 10000 }, // BPF = 0.49
    elecRate: 0.10,
    gasRate: 1.0,
    pvOverrideEnabled: true,
    pvOverrideKwh: 2000,
    endUses
  });
  assert.strictEqual(noCap.leedV41.cost.capApplied, false, 'PV < 5% does not trigger cap');
  assert.strictEqual(noCap.leedV41.ghg.capApplied, false, 'GHG PV < 5% does not trigger cap');
  assert(noCap.leedV41.cost.bbp > 0);
  assert(noCap.leedV41.ghg.bbp > 0);

  // With 5% PV cap (PV = 12,000 kWh / 120,000 kWh = 10% > 5% => +0.05 penalty)
  const withCap = TargetsModule.computeTargetAnalysis({
    standardId: 'leed_v41',
    climateZone: '4C',
    netConditionedArea: 10000,
    areaBreakdown: { 'Office': 10000 },
    elecRate: 0.10,
    gasRate: 1.0,
    pvOverrideEnabled: true,
    pvOverrideKwh: 12000,
    endUses
  });
  assert.strictEqual(withCap.leedV41.cost.capApplied, true, 'PV > 5% triggers cost cap');
  approx(withCap.leedV41.cost.capPenalty, 0.05, 1e-6, 'Cost cap penalty = 10% - 5% = 0.05');
  assert.strictEqual(withCap.leedV41.ghg.capApplied, true, 'PV > 5% triggers GHG cap');
  approx(withCap.leedV41.ghg.capPenalty, 0.05, 1e-6, 'GHG cap penalty = 10% - 5% = 0.05');
}

// 5. LEED v4.0
{
  const v40 = TargetsModule.computeTargetAnalysis({
    standardId: 'leed_v40',
    netConditionedArea: 10000,
    areaBreakdown: { 'Multifamily': 10000 },
    elecRate: 0.10,
    gasRate: 1.0,
    pvOverrideEnabled: true,
    pvOverrideKwh: 5000,
    endUses: [
      { raw: 'Interior Lighting', label: 'Interior Lighting', baseElecKwh: 100000, baseGasTherm: 0, propElecKwh: 75000, propGasTherm: 0 }
    ]
  });
  // Base cost = 10,000; Prop = 7,500; PV = 500; Net = 7,000 => 30% improvement
  approx(v40.leedV40.pctImprovement, 30.0, 1e-6, 'LEED v4.0 % cost improvement');
}

console.log('ALL ENERGY TARGETS UNIT & REGRESSION TESTS PASSED!');
