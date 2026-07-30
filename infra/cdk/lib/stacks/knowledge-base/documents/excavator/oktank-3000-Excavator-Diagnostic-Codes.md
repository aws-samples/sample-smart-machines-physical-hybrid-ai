# Oktank 3000 Excavator Diagnostic Code System
## Format: [Letter][Number][Number]

---

## **Code Structure Philosophy**

### **Letter Prefixes (System Categories)**
- **E** = Engine System
- **O** = Oil System
- **C** = Coolant System
- **F** = Fuel System
- **H** = Hydraulic System
- **T** = Track System

### **Number Ranges (Severity & Type)**
- **01-19**: Sensor/Reading Errors
- **20-39**: Low Value Warnings
- **40-59**: High Value Warnings
- **60-79**: Critical Alarms
- **80-99**: System Failures

---

## **ENGINE SYSTEM CODES (E##)**

### **Engine RPM Issues (E01-E09)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| E01 | Engine RPM Sensor Error | RPM reading invalid or erratic | Warning |
| E02 | Engine RPM Below Minimum | RPM < 700 (below idle threshold) | Warning |
| E03 | Engine RPM Low at Load | RPM < 1200 when under load | Warning |
| E04 | Engine RPM Erratic | RPM fluctuates >200 RPM/second | Warning |
| E05 | Engine RPM High Warning | RPM > 2200 (above normal max) | Warning |
| E06 | Engine RPM Critical High | RPM > 2400 (overspeed) | Critical |
| E07 | Engine RPM Zero with Key On | Engine not running but should be | Alert |
| E08 | Engine Stall Detected | RPM drops to 0 unexpectedly | Critical |
| E09 | Engine Speed Control Failure | Unable to maintain target RPM | Warning |

### **Engine Temperature Issues (E40-E49)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| E40 | Engine Temp Sensor Error | Temperature reading invalid | Warning |
| E41 | Engine Temp Below Normal | Temp < 60°C after 10 min operation | Warning |
| E42 | Engine Temp Rising Fast | Temp increase >5°C in 30 seconds | Warning |
| E43 | Engine Temp High Warning | Temp 90-95°C | Warning |
| E44 | Engine Temp Critical High | Temp > 95°C | Critical |
| E45 | Engine Overheating Imminent | Temp > 98°C | Critical |
| E46 | Engine Temp Unstable | Temp fluctuates >10°C rapidly | Warning |
| E47 | Engine Cooling System Fault | Temp rising despite low load | Warning |

### **Operating Hours Issues (E10-E19)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| E10 | Operating Hours Sensor Error | Hours meter malfunction | Info |
| E11 | Maintenance Due - 250 Hours | 250 hours since last service | Info |
| E12 | Maintenance Due - 500 Hours | 500 hours since last service | Warning |
| E13 | Maintenance Due - 1000 Hours | 1000 hours since last service | Warning |
| E14 | Maintenance Overdue | >1200 hours since last service | Alert |
| E15 | Major Service Required | 2000+ hours reached | Alert |

---

## **OIL SYSTEM CODES (O##)**

### **Oil Temperature Issues (O40-O49)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| O40 | Oil Temp Sensor Error | Temperature reading invalid | Warning |
| O41 | Oil Temp Below Normal | Temp < 70°C during operation | Info |
| O42 | Oil Temp High Warning | Temp 105-110°C | Warning |
| O43 | Oil Temp Critical High | Temp > 110°C | Critical |
| O44 | Oil Temp Rising Fast | Temp increase >8°C in 1 minute | Warning |
| O45 | Oil Cooling System Fault | High temp despite low load | Warning |

### **Oil Pressure Issues (O20-O39)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| O20 | Oil Pressure Sensor Error | Pressure reading invalid | Warning |
| O21 | Oil Pressure Low Warning | Pressure 30-35 PSI | Warning |
| O22 | Oil Pressure Critical Low | Pressure < 30 PSI | Critical |
| O23 | Oil Pressure Very Low | Pressure < 25 PSI | Critical |
| O24 | Oil Pressure Zero | Pressure = 0 PSI with engine running | Critical |
| O25 | Oil Pressure Fluctuating | Pressure varies >10 PSI rapidly | Warning |
| O26 | Oil Pressure Drop Detected | Sudden drop >15 PSI | Critical |
| O50 | Oil Pressure High Warning | Pressure > 60 PSI | Warning |
| O51 | Oil Pressure Critical High | Pressure > 70 PSI | Critical |

### **Oil Level Issues (O60-O69)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| O60 | Oil Level Sensor Error | Level reading invalid | Warning |
| O61 | Oil Level Low Warning | Level 70-75% | Warning |
| O62 | Oil Level Critical Low | Level < 70% | Critical |
| O63 | Oil Level Very Low | Level < 60% | Critical |
| O64 | Oil Level Dropping Fast | Level drops >5% in 1 hour | Critical |
| O65 | Oil Leak Suspected | Rapid level decrease detected | Critical |
| O66 | Add Oil Required | Level < 75% for extended period | Alert |

---

## **COOLANT SYSTEM CODES (C##)**

### **Coolant Temperature Issues (C40-C49)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| C40 | Coolant Temp Sensor Error | Temperature reading invalid | Warning |
| C41 | Coolant Temp Below Normal | Temp < 65°C during operation | Info |
| C42 | Coolant Temp High Warning | Temp 88-92°C | Warning |
| C43 | Coolant Temp Critical High | Temp > 92°C | Critical |
| C44 | Coolant Temp Very High | Temp > 95°C | Critical |
| C45 | Coolant Temp Rising Fast | Temp increase >5°C in 30 seconds | Warning |
| C46 | Coolant System Overheating | Temp > 92°C for >1 minute | Critical |
| C47 | Thermostat Malfunction Suspected | Temp stuck or erratic | Warning |

### **Coolant Level Issues (C60-C69)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| C60 | Coolant Level Sensor Error | Level reading invalid | Warning |
| C61 | Coolant Level Low Warning | Level 65-70% | Warning |
| C62 | Coolant Level Critical Low | Level < 65% | Critical |
| C63 | Coolant Level Very Low | Level < 55% | Critical |
| C64 | Coolant Level Dropping Fast | Level drops >5% in 30 minutes | Critical |
| C65 | Coolant Leak Suspected | Rapid level decrease detected | Critical |
| C66 | Add Coolant Required | Level < 70% for extended period | Alert |
| C67 | Coolant System Pressure Loss | Level low + temp high | Critical |

---

## **FUEL SYSTEM CODES (F##)**

### **Fuel Level Issues (F20-F29)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| F20 | Fuel Level Sensor Error | Level reading invalid | Warning |
| F21 | Fuel Level Low Warning | Level 20-30% | Warning |
| F22 | Fuel Level Critical Low | Level < 20% | Alert |
| F23 | Fuel Level Very Low | Level < 15% | Critical |
| F24 | Refuel Required Soon | Level < 25% | Info |
| F25 | Fuel Reserve Only | Level < 20% | Alert |
| F26 | Fuel Level Dropping Fast | Abnormal consumption rate | Warning |

### **Fuel Consumption Issues (F30-F39)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| F30 | Fuel Consumption Sensor Error | Reading invalid or missing | Warning |
| F31 | Fuel Consumption High | Rate > 16 L/h consistently | Info |
| F32 | Fuel Consumption Very High | Rate > 18 L/h | Warning |
| F33 | Fuel Consumption Abnormal | Rate inconsistent with load | Warning |
| F34 | Fuel Efficiency Degraded | Higher consumption than expected | Info |
| F35 | Fuel Leak Suspected | High consumption with low work | Warning |
| F36 | Fuel System Fault | Consumption rate erratic | Warning |

---

## **HYDRAULIC SYSTEM CODES (H##)**

### **Hydraulic System Pressure Issues (H20-H39)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| H20 | Hydraulic Pressure Sensor Error | Pressure reading invalid | Warning |
| H21 | Hydraulic Pressure Low Warning | Pressure 2500-2700 PSI | Warning |
| H22 | Hydraulic Pressure Critical Low | Pressure < 2500 PSI | Critical |
| H23 | Hydraulic Pressure Very Low | Pressure < 2300 PSI | Critical |
| H24 | Hydraulic Pressure Unstable | Pressure fluctuates >200 PSI | Warning |
| H25 | Hydraulic Pressure Drop | Sudden drop >300 PSI | Critical |
| H50 | Hydraulic Pressure High Warning | Pressure > 3100 PSI | Warning |
| H51 | Hydraulic Pressure Critical High | Pressure > 3300 PSI | Critical |
| H52 | Hydraulic Relief Valve Active | Pressure at max limit | Warning |

### **Hydraulic Pump Issues (H30-H39)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| H30 | Hydraulic Pump Pressure Sensor Error | Reading invalid | Warning |
| H31 | Hydraulic Pump Pressure Low Warning | Pressure 2200-2600 PSI | Warning |
| H32 | Hydraulic Pump Pressure Critical Low | Pressure < 2200 PSI | Critical |
| H33 | Hydraulic Pump Pressure Very Low | Pressure < 2000 PSI | Critical |
| H34 | Hydraulic Pump Not Building Pressure | Pressure stays low at high RPM | Critical |
| H35 | Hydraulic Pump Cavitation Suspected | Erratic pressure + noise | Warning |
| H53 | Hydraulic Pump Pressure High | Pressure > 3000 PSI | Warning |
| H54 | Hydraulic Pump Overpressure | Pressure > 3200 PSI | Critical |

### **Hydraulic Pump RPM Issues (H01-H09)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| H01 | Hydraulic Pump RPM Sensor Error | RPM reading invalid | Warning |
| H02 | Hydraulic Pump RPM Low | RPM < 1000 during operation | Warning |
| H03 | Hydraulic Pump RPM Mismatch | RPM not matching engine RPM | Warning |
| H04 | Hydraulic Pump RPM Erratic | RPM fluctuating abnormally | Warning |
| H05 | Hydraulic Pump Stalled | RPM = 0 with engine running | Critical |
| H55 | Hydraulic Pump RPM High | RPM > 1950 | Warning |
| H56 | Hydraulic Pump Overspeeding | RPM > 2100 | Critical |

### **Hydraulic Fluid Temperature Issues (H40-H49)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| H40 | Hydraulic Fluid Temp Sensor Error | Temperature reading invalid | Warning |
| H41 | Hydraulic Fluid Temp Below Normal | Temp < 50°C during operation | Info |
| H42 | Hydraulic Fluid Temp High Warning | Temp 80-85°C | Warning |
| H43 | Hydraulic Fluid Temp Critical High | Temp > 85°C | Critical |
| H44 | Hydraulic Fluid Temp Very High | Temp > 90°C | Critical |
| H45 | Hydraulic Fluid Temp Rising Fast | Temp increase >8°C in 2 minutes | Warning |
| H46 | Hydraulic Cooling System Fault | High temp despite low load | Warning |

### **Hydraulic Fluid Level Issues (H60-H69)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| H60 | Hydraulic Fluid Level Sensor Error | Level reading invalid | Warning |
| H61 | Hydraulic Fluid Level Low Warning | Level 70-75% | Warning |
| H62 | Hydraulic Fluid Level Critical Low | Level < 70% | Critical |
| H63 | Hydraulic Fluid Level Very Low | Level < 60% | Critical |
| H64 | Hydraulic Fluid Level Dropping Fast | Level drops >5% in 30 minutes | Critical |
| H65 | Hydraulic Leak Suspected | Rapid level decrease detected | Critical |
| H66 | Add Hydraulic Fluid Required | Level < 75% for extended period | Alert |
| H67 | Hydraulic System Contamination | Level reading abnormal | Warning |

---

## **TRACK SYSTEM CODES (T##)**

### **Left Track Speed Issues (T01-T09)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| T01 | Left Track Speed Sensor Error | Speed reading invalid | Warning |
| T02 | Left Track Speed Zero with Command | Track not moving when commanded | Warning |
| T03 | Left Track Speed Low | Speed abnormally low for command | Warning |
| T04 | Left Track Speed Erratic | Speed fluctuating abnormally | Warning |
| T05 | Left Track Slipping | Speed inconsistent with engine power | Warning |
| T55 | Left Track Overspeed | Speed > 5.5 km/h | Warning |

### **Left Track Tension Issues (T20-T29)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| T20 | Left Track Tension Sensor Error | Tension reading invalid | Warning |
| T21 | Left Track Tension Low Warning | Tension 50-55 kN | Warning |
| T22 | Left Track Tension Critical Low | Tension < 50 kN | Critical |
| T23 | Left Track Too Loose | Tension < 45 kN | Critical |
| T24 | Left Track Tension Dropping | Tension decreasing rapidly | Warning |
| T50 | Left Track Tension High Warning | Tension 75-80 kN | Warning |
| T51 | Left Track Tension Critical High | Tension > 80 kN | Critical |
| T52 | Left Track Too Tight | Tension > 85 kN | Critical |
| T53 | Left Track Tension Fluctuating | Tension varies >10 kN rapidly | Warning |

### **Right Track Speed Issues (T10-T19)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| T10 | Right Track Speed Sensor Error | Speed reading invalid | Warning |
| T11 | Right Track Speed Zero with Command | Track not moving when commanded | Warning |
| T12 | Right Track Speed Low | Speed abnormally low for command | Warning |
| T13 | Right Track Speed Erratic | Speed fluctuating abnormally | Warning |
| T14 | Right Track Slipping | Speed inconsistent with engine power | Warning |
| T56 | Right Track Overspeed | Speed > 5.5 km/h | Warning |

### **Right Track Tension Issues (T30-T39)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| T30 | Right Track Tension Sensor Error | Tension reading invalid | Warning |
| T31 | Right Track Tension Low Warning | Tension 50-55 kN | Warning |
| T32 | Right Track Tension Critical Low | Tension < 50 kN | Critical |
| T33 | Right Track Too Loose | Tension < 45 kN | Critical |
| T34 | Right Track Tension Dropping | Tension decreasing rapidly | Warning |
| T57 | Right Track Tension High Warning | Tension 75-80 kN | Warning |
| T58 | Right Track Tension Critical High | Tension > 80 kN | Critical |
| T59 | Right Track Too Tight | Tension > 85 kN | Critical |
| T60 | Right Track Tension Fluctuating | Tension varies >10 kN rapidly | Warning |

### **Track Synchronization Issues (T70-T79)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| T70 | Track Speed Mismatch | Left vs Right speed difference > 0.5 km/h | Warning |
| T71 | Track Tension Imbalance | Left vs Right tension difference > 10 kN | Warning |
| T72 | Track System Asymmetric | Multiple imbalances detected | Warning |
| T73 | Left Track Binding | High tension with low speed | Warning |
| T74 | Right Track Binding | High tension with low speed | Warning |
| T75 | Track Alignment Issue | Consistent speed mismatch | Warning |
| T76 | Track Control System Fault | Unable to synchronize tracks | Critical |

---

## **SYSTEM-WIDE CODES (S##)**

### **Communication & Sensor Issues (S80-S89)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| S80 | Multiple Sensor Failures | 3+ sensors reporting errors | Critical |
| S81 | CAN Bus Communication Error | Data link failure | Critical |
| S82 | Control Module Communication Loss | ECM not responding | Critical |
| S83 | Sensor Power Supply Failure | Multiple sensors offline | Critical |
| S84 | Data Logging System Error | Unable to record metrics | Warning |
| S85 | Display System Error | Monitor communication fault | Warning |

### **System Alarms (S90-S99)**
| Code | Description | Trigger Condition | Severity |
|------|-------------|-------------------|----------|
| S90 | Multiple Critical Alarms Active | 2+ critical codes active | Critical |
| S91 | System Shutdown Recommended | Critical conditions present | Critical |
| S92 | Emergency Stop Activated | Manual or automatic shutdown | Critical |
| S93 | Service Required Immediately | Multiple warning conditions | Alert |
| S94 | Reduced Performance Mode | System operating in safe mode | Warning |
| S95 | Calibration Required | Sensor drift detected | Info |

---

## **SEVERITY LEVELS & RESPONSE ACTIONS**

### **Info**
- **Priority**: Low
- **Action**: Monitor, note for maintenance
- **Display**: Blue indicator
- **Operator Action**: None required immediately

### **Warning**
- **Priority**: Medium
- **Action**: Monitor closely, schedule maintenance
- **Display**: Yellow indicator
- **Operator Action**: Reduce load, monitor condition

### **Alert**
- **Priority**: High
- **Action**: Address soon, avoid heavy operation
- **Display**: Orange indicator
- **Operator Action**: Complete current task, then service

### **Critical**
- **Priority**: Immediate
- **Action**: Stop operation, investigate immediately
- **Display**: Red indicator, audible alarm
- **Operator Action**: Stop machine, shut down if necessary

---

## **CODE USAGE EXAMPLES**

### **Scenario 1: Engine Overheating**
```
Primary Code: E44 (Engine Temp Critical High)
Related Codes:
- C42 (Coolant Temp High Warning)
- O42 (Oil Temp High Warning)
- H42 (Hydraulic Fluid Temp High Warning)

Action: Shutdown immediately, check cooling system
```

### **Scenario 2: Low Oil Pressure**
```
Primary Code: O22 (Oil Pressure Critical Low)
Related Codes:
- O62 (Oil Level Critical Low)
- E43 (Engine Temp High Warning)

Action: Stop engine immediately, check oil level and leaks
```

### **Scenario 3: Hydraulic System Failure**
```
Primary Code: H22 (Hydraulic Pressure Critical Low)
Related Codes:
- H32 (Hydraulic Pump Pressure Critical Low)
- H62 (Hydraulic Fluid Level Critical Low)
- H65 (Hydraulic Leak Suspected)

Action: Stop operation, inspect hydraulic system for leaks
```

### **Scenario 4: Track Imbalance**
```
Primary Code: T70 (Track Speed Mismatch)
Related Codes:
- T71 (Track Tension Imbalance)
- T23 (Left Track Too Loose)
- T58 (Right Track Tension Critical High)

Action: Adjust track tensions, check alignment
```

### **Scenario 5: Fuel System Alert**
```
Primary Code: F22 (Fuel Level Critical Low)
Related Codes:
- F31 (Fuel Consumption High)
- E05 (Engine RPM High Warning)

Action: Refuel soon, investigate high consumption
```

---

## **DIAGNOSTIC CODE PRIORITY MATRIX**

### **Immediate Shutdown Required**
- E08 (Engine Stall Detected)
- E44, E45 (Engine Critical Overheating)
- O22, O23, O24 (Critical Oil Pressure)
- C43, C44, C46 (Critical Coolant Issues)
- H22, H23, H34 (Critical Hydraulic Failure)
- S90, S91, S92 (System-wide Emergencies)

### **Stop Operation & Investigate**
- O62, O63, O65 (Critical Oil Level)
- C62, C63, C67 (Critical Coolant Level)
- H62, H63, H65 (Critical Hydraulic Level)
- T22, T32 (Critical Track Tension Low)
- T51, T58 (Critical Track Tension High)

### **Complete Task Then Service**
- E43 (Engine Temp High Warning)
- O21, O42 (Oil Warnings)
- C42, C61 (Coolant Warnings)
- F21, F22 (Low Fuel)
- H21, H42, H61 (Hydraulic Warnings)

### **Monitor & Schedule Maintenance**
- E11-E15 (Maintenance Due)
- All sensor error codes (##01)
- All "Low Warning" codes
- All "High Warning" codes

---

## **MAINTENANCE SCHEDULE TRIGGERS**

### **Preventive Maintenance Codes**
| Code | Service Required | Interval |
|------|------------------|----------|
| E11 | Oil & Filter Change | 250 hours |
| E12 | Full Service Inspection | 500 hours |
| E13 | Major Service | 1000 hours |
| E14 | Overhaul Inspection | 2000 hours |
| S95 | Sensor Calibration | 500 hours or as needed |

---

## **QUICK REFERENCE CHART**

```
┌──────────────────────────────────────────────────┐
│  SYSTEM  │  SENSOR  │  LOW  │  HIGH  │  CRITICAL │
├──────────┼──────────┼───────┼────────┼───────────┤
│  Engine  │   E01    │  E02  │  E05   │    E44    │
│   Oil    │   O20    │  O21  │  O50   │    O22    │
│ Coolant  │   C40    │  C61  │  C42   │    C62    │
│   Fuel   │   F20    │  F21  │  F31   │    F22    │
│Hydraulic │   H20    │  H21  │  H50   │    H22    │
│  Track   │   T01    │  T21  │  T50   │    T22    │
└──────────────────────────────────────────────────┘
```

---

**Document Version:** 1.0  
**Code Format:** [Letter][Number][Number]  
**Total Codes Defined:** 150+  
**Systems Covered:** 6 Primary + 1 System-wide  
**Last Updated:** October 2025
