/* ==========================================================================
   Q-SHIELD X | Anatomical Registry & Organ Interaction Controller
   Covers all 17 navigable anatomical regions & internal organs.
   ========================================================================== */

(function (global) {
  'use strict';

  const ORGANS = [
    {
      id: 'brain',
      name: 'Brain',
      module: 'Q-NEURO INTELLIGENCE',
      region: 'Cranial Vault',
      functionDesc:
        'Central command of cognition, motor coordination, autonomic regulation, and sensory integration via cortical networks and brainstem pathways.',
      parameters: [
        { label: 'Neural Sync Index', value: '94.2% (Illustrative)' },
        { label: 'Autonomic Balance', value: 'Sympathetic / Vagal' },
        { label: 'Sleep / Recovery', value: '7.4 hrs (Illustrative)' },
        { label: 'Signal Integrity', value: 'Illustrative 3D' }
      ],
      details: [
        'Cerebral hemispheres, cerebellum, and brainstem pathways visualized.',
        'Supports cognitive fatigue screening & autonomic stress context when paired with HRV sensors.',
        'Animated synapse pulses represent conceptual neural signaling (not live EEG).'
      ],
      modules: ['Q-EXPLAIN AI', 'Q-RISK ENGINE', 'Q-CARE ASSISTANT'],
      exploreUrl: 'explain-ai.html'
    },
    {
      id: 'heart',
      name: 'Heart',
      module: 'Q-HEART INTELLIGENCE',
      region: 'Thoracic Mediastinum',
      functionDesc:
        'Four-chambered muscular pump driving systemic and pulmonary circulation through coordinated electrical depolarization and mechanical contraction.',
      parameters: [
        { label: 'Heart Rate', value: '72 BPM (Illustrative)' },
        { label: 'HRV (RMSSD)', value: '48 ms (Illustrative)' },
        { label: 'ECG Lead Status', value: 'AD8232 Ready' },
        { label: 'Signal Quality', value: '98% Clean (Illustrative)' }
      ],
      details: [
        'Heartbeat monitoring and pulse-rate history tracking.',
        'ECG waveform visualization when supported by AD8232 / clinical lead hardware.',
        'HRV analysis when reliable RR-interval data exists; optical MAX30102 sensor integration.'
      ],
      modules: ['Q-HEALTH MONITOR', 'Q-RISK ENGINE', 'HYBRID Q-ML ENGINE'],
      exploreUrl: 'heartbeat.html'
    },
    {
      id: 'lungs',
      name: 'Lungs',
      module: 'Q-RESPIRA INTELLIGENCE',
      region: 'Thoracic Cavity',
      functionDesc:
        'Paired alveolar gas-exchange organs oxygenating pulmonary capillary blood and eliminating carbon dioxide through rhythmic diaphragmatic ventilation.',
      parameters: [
        { label: 'SpO2 Saturation', value: '98.4% (Illustrative)' },
        { label: 'Resp. Rate', value: '15 br/min (Illustrative)' },
        { label: 'Pulse Oximetry', value: 'MAX30102 Ready' },
        { label: 'Expansion Cycle', value: 'Illustrative 3D' }
      ],
      details: [
        'Left (2-lobe) and right (3-lobe) lung structures with trachea & bronchial bifurcation.',
        'Respiratory monitoring interface compatible with pulse oximetry and chest-strap cadence.',
        'Breathing animation illustrates tidal volume expansion (non-diagnostic visual).'
      ],
      modules: ['Q-HEALTH MONITOR', 'Q-REPORT INTELLIGENCE', 'Q-CARE ASSISTANT'],
      exploreUrl: 'heartbeat.html'
    },
    {
      id: 'liver',
      name: 'Liver',
      module: 'Q-LIVER INTELLIGENCE',
      region: 'Right Upper Abdomen',
      functionDesc:
        'Primary metabolic, detoxification, bile-synthesis, and plasma-protein regulatory organ processing nutrients and biomarkers from portal circulation.',
      parameters: [
        { label: 'ALT / AST Panel', value: 'Report OCR Ready' },
        { label: 'Bilirubin Ref.', value: '0.2–1.2 mg/dL' },
        { label: 'Metabolic Status', value: 'Nominal (Illustrative)' },
        { label: 'Data Source', value: 'Lab PDF / OCR' }
      ],
      details: [
        '3D dual-lobe hepatic visualization positioned beneath the right hemidiaphragm.',
        'Pairs with Q-REPORT INTELLIGENCE to parse LFT lab PDFs (ALT, AST, ALP, Bilirubin).',
        'Supports explainable risk flags when laboratory biomarkers deviate from reference ranges.'
      ],
      modules: ['Q-REPORT INTELLIGENCE', 'Q-EXPLAIN AI', 'Q-RISK ENGINE'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'kidneys',
      name: 'Kidneys',
      module: 'Q-RENAL INTELLIGENCE',
      region: 'Retroperitoneal Flanks',
      functionDesc:
        'Bilateral filtration organs regulating extracellular fluid volume, electrolyte balance, acid-base homeostasis, and metabolic waste excretion.',
      parameters: [
        { label: 'eGFR / Creatinine', value: 'Report OCR Ready' },
        { label: 'Hydration Cue', value: 'Balanced (Illustrative)' },
        { label: 'Electrolytes', value: 'Na+ / K+ Tracked' }
      ],
      details: [
        'Bilateral kidneys positioned within the upper retroperitoneal abdomen.',
        'Integrates renal lab panel trends (Serum Creatinine, BUN, eGFR) from uploaded PDFs.',
        'Supports medication-safety and hydration awareness guidance via Q-CARE.'
      ],
      modules: ['Q-REPORT INTELLIGENCE', 'Q-RISK ENGINE', 'Q-CARE ASSISTANT'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'stomach',
      name: 'Stomach',
      module: 'Q-DIGEST INTELLIGENCE',
      region: 'Left Upper Abdomen',
      functionDesc:
        'Muscular J-shaped digestive chamber initiating enzymatic protein breakdown, gastric acid barrier defense, and regulated chyme transit.',
      parameters: [
        { label: 'Metabolic Window', value: 'Post-Prandial' },
        { label: 'Symptom Log', value: 'Q-CARE Ready' },
        { label: 'Nutrition Notes', value: 'Tracked (Illustrative)' },
        { label: 'Visualization', value: 'Illustrative 3D' }
      ],
      details: [
        '3D curved gastric anatomy between esophagus and duodenal junction.',
        'Connects symptom logs and dietary triggers with Q-CARE safe health guidance.',
        'Tracks lab markers such as fasting glucose and lipid profiles from medical reports.'
      ],
      modules: ['Q-CARE ASSISTANT', 'Q-REPORT INTELLIGENCE', 'Q-EXPLAIN AI'],
      exploreUrl: 'chatbot.html'
    },
    {
      id: 'intestines',
      name: 'Intestines',
      module: 'Q-DIGEST INTELLIGENCE',
      region: 'Lower Abdomen',
      functionDesc:
        'Small and large bowel structures support digestion, nutrient absorption, water balance, and waste transit.',
      parameters: [
        { label: 'Small Bowel', value: 'Nutrient Absorption' },
        { label: 'Large Bowel', value: 'Water Balance' },
        { label: 'Position', value: 'Lower Abdomen' },
        { label: 'Visualization', value: 'Illustrative 3D' }
      ],
      details: [
        'Illustrative small-bowel coils sit inside the large-bowel frame below the stomach.',
        'The model is for visual reference and is not clinically scaled.'
      ],
      modules: ['Q-CARE ASSISTANT', 'Q-REPORT INTELLIGENCE'],
      exploreUrl: 'chatbot.html'
    },
    {
      id: 'pancreas',
      name: 'Pancreas',
      module: 'Q-DIGEST INTELLIGENCE',
      region: 'Upper Abdomen',
      functionDesc:
        'The pancreas lies behind the stomach and contributes digestive enzymes and blood-glucose regulation.',
      parameters: [
        { label: 'Position', value: 'Behind the Stomach' },
        { label: 'Function', value: 'Digestive + Endocrine' },
        { label: 'Visualization', value: 'Illustrative 3D' },
        { label: 'Clinical Data', value: 'Not Connected' }
      ],
      details: [
        'Shown across the upper abdomen, posterior to the stomach.',
        'Illustrative geometry only; no clinical measurements are represented.'
      ],
      modules: ['Q-CARE ASSISTANT', 'Q-REPORT INTELLIGENCE'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'gallbladder',
      name: 'Gallbladder',
      module: 'Q-DIGEST INTELLIGENCE',
      region: 'Under the Liver',
      functionDesc:
        'A small sac beneath the liver that stores and releases bile into the digestive tract.',
      parameters: [
        { label: 'Position', value: 'Under the Liver' },
        { label: 'System', value: 'Hepatobiliary' },
        { label: 'Visualization', value: 'Illustrative 3D' },
        { label: 'Clinical Data', value: 'Not Connected' }
      ],
      details: [
        'Placed beneath the liver with a short illustrative bile duct.',
        'The model is for visual reference and is not clinically scaled.'
      ],
      modules: ['Q-CARE ASSISTANT', 'Q-REPORT INTELLIGENCE'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'spleen',
      name: 'Spleen',
      module: 'Q-HEMATOLOGY',
      region: 'Left Upper Abdomen',
      functionDesc:
        'An organ in the left upper abdomen involved in blood filtration and immune function.',
      parameters: [
        { label: 'Position', value: 'Left Upper Abdomen' },
        { label: 'System', value: 'Immune + Blood' },
        { label: 'Visualization', value: 'Illustrative 3D' },
        { label: 'Clinical Data', value: 'Not Connected' }
      ],
      details: [
        'Placed beside the stomach, beneath the left side of the diaphragm.',
        'Illustrative geometry only; no clinical measurements are represented.'
      ],
      modules: ['Q-CARE ASSISTANT', 'Q-REPORT INTELLIGENCE'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'skeleton',
      name: 'Skeletal System',
      module: 'Q-STRUCTURAL FRAME',
      region: 'Full Axial & Appendicular',
      functionDesc:
        'Rigid mineralized framework protecting vital thoracic and cranial organs, anchoring musculature, and housing hematopoietic bone marrow.',
      parameters: [
        { label: 'Axial Spine', value: '19 Segments' },
        { label: 'Thoracic Cage', value: '8 Rib Pairs + Sternum' },
        { label: 'DEXA / Calcium', value: 'Report OCR Ready' },
        { label: 'Exploration', value: '360° Layer View' }
      ],
      details: [
        'Includes cranium, curved vertebral column, sternum, ribcage, clavicles, pelvis, and limb bones.',
        'Use the Skeletal System layer toggle to inspect internal organs through the bony frame.',
        'Supports vitamin D, calcium, and orthopedic report tracking.'
      ],
      modules: ['Q-REPORT INTELLIGENCE', 'Q-CARE ASSISTANT'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'head',
      name: 'Head',
      module: 'Q-CRANIAL REGION',
      region: 'Superior / Craniofacial',
      functionDesc:
        'Houses the central nervous system, special sensory organs, and upper airway entry points critical for neuro-vascular monitoring.',
      parameters: [
        { label: 'Skin Temp Est.', value: '36.7 °C (Illustrative)' },
        { label: 'Cranial Focus', value: 'Brain + Skull' },
        { label: 'Alertness Log', value: 'Nominal (Illustrative)' },
        { label: 'Triage Support', value: 'Q-CARE Active' }
      ],
      details: [
        'Regional access point for Brain (Q-NEURO), skull vault, and headache/dizziness symptom triage.',
        'Select Brain directly for neural pathway and autonomic analysis.'
      ],
      modules: ['Q-NEURO', 'Q-CARE ASSISTANT'],
      exploreUrl: 'chatbot.html'
    },
    {
      id: 'neck',
      name: 'Neck',
      module: 'Q-CERVICAL CONDUIT',
      region: 'Cervical Spine & Airway',
      functionDesc:
        'Vital anatomical corridor carrying the cervical spinal cord, carotid vasculature, trachea, esophagus, and thyroid endocrine gland.',
      parameters: [
        { label: 'Carotid Pulse', value: '72 BPM (Illustrative)' },
        { label: 'TSH / Thyroid', value: 'Report OCR Ready' },
        { label: 'Airway Axis', value: 'Trachea Visible' },
        { label: 'Signal Conduit', value: 'Brain → Spine' }
      ],
      details: [
        'Links cranial neural signals to thoracic autonomic and cardiac pathways.',
        'Supports thyroid panel (TSH, Free T3/T4) tracking inside Q-REPORT INTELLIGENCE.'
      ],
      modules: ['Q-REPORT INTELLIGENCE', 'Q-HEALTH MONITOR'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'chest',
      name: 'Chest',
      module: 'Q-THORACIC REGION',
      region: 'Ribcage & Cardiopulmonary',
      functionDesc:
        'Protective musculoskeletal thorax enclosing the heart, great vessels, and bilateral lungs for continuous cardiopulmonary coordination.',
      parameters: [
        { label: 'Cardio-Resp Sync', value: 'Optimal (Illustrative)' },
        { label: 'ECG + SpO2', value: 'AD8232 + MAX30102' },
        { label: 'BP Reference', value: '118/76 mmHg (Illustrative)' },
        { label: 'Risk Triage', value: 'Red-Flag Aware' }
      ],
      details: [
        'Regional hub combining Q-HEART and Q-RESPIRA telemetry.',
        'Chest-pain queries in Q-CARE automatically trigger emergency escalation guidance.'
      ],
      modules: ['Q-HEART', 'Q-RESPIRA', 'Q-RISK ENGINE'],
      exploreUrl: 'heartbeat.html'
    },
    {
      id: 'abdomen',
      name: 'Abdomen',
      module: 'Q-METABOLIC REGION',
      region: 'Peritoneal & Retroperitoneal',
      functionDesc:
        'Houses digestive, hepatobiliary, metabolic, and renal filtration organs monitored via blood chemistry and clinical symptom context.',
      parameters: [
        { label: 'Organs Included', value: 'Liver, Stomach, Pancreas, Gallbladder, Spleen, Intestines, Kidneys' },
        { label: 'Metabolic Panel', value: 'BMP / CMP Ready' },
        { label: 'Fasting Glucose', value: '94 mg/dL (Illustrative)' },
        { label: 'AI Explainability', value: 'SHAP / LIME' }
      ],
      details: [
        'Shows the liver, stomach, pancreas, gallbladder, spleen, intestines, and kidneys in their illustrative abdominal regions.',
        'Explore individual internal organs by clicking directly in the 3D viewport.'
      ],
      modules: ['Q-REPORT INTELLIGENCE', 'Q-EXPLAIN AI'],
      exploreUrl: 'reports.html'
    },
    {
      id: 'arms',
      name: 'Arms',
      module: 'Q-PERIPHERAL SENSORS',
      region: 'Upper Extremities',
      functionDesc:
        'Upper appendicular musculoskeletal and peripheral neuro-vascular limbs — primary attachment site for optical PPG, ECG electrodes, and BP cuffs.',
      parameters: [
        { label: 'BP Cuff Site', value: 'Brachial Artery' },
        { label: 'PPG Fingertip', value: 'MAX30102 Sensor' },
        { label: 'Temp Probe', value: '36.6 °C (Illustrative)' },
        { label: 'Motor Tracts', value: 'Brachial Plexus' }
      ],
      details: [
        'Represents peripheral sensor acquisition sites (wrist/finger PPG & upper-arm validated BP).',
        'Visualizes brachial nerve pathways extending from the cervical spinal cord.'
      ],
      modules: ['Q-HEALTH MONITOR', 'HARDWARE PIPELINE'],
      exploreUrl: 'heartbeat.html'
    },
    {
      id: 'legs',
      name: 'Legs',
      module: 'Q-MOBILITY & VASCULAR',
      region: 'Lower Extremities',
      functionDesc:
        'Weight-bearing lower limbs powered by femoral-tibial skeletal leverage, sciatic innervation, and deep venous return.',
      parameters: [
        { label: 'Daily Mobility', value: '7,840 Steps (Illustrative)' },
        { label: 'Sciatic Conduit', value: 'Nervous Layer' },
        { label: 'Perfusion Index', value: 'Nominal (Illustrative)' },
        { label: 'Skeletal Alignment', value: 'Femur + Tibia' }
      ],
      details: [
        'Shows full head-to-feet holographic anatomy with skeletal and sciatic nerve layers.',
        'Supports activity, recovery, and peripheral circulation awareness.'
      ],
      modules: ['Q-HEALTH MONITOR', 'Q-RISK ENGINE'],
      exploreUrl: 'dashboard.html'
    }
  ];

  function getOrganById(id) {
    return ORGANS.find((o) => o.id === id) || ORGANS[1]; // default Heart
  }

  global.QXOrgans = {
    LIST: ORGANS,
    getById: getOrganById
  };
})(window);
