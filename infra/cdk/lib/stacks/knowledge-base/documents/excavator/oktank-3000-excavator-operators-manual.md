# OkTank-3000 Excavator Operator's Manual

**Model:** OkTank-3000 Series Heavy-Duty Hydraulic Excavator  
**Manual Version:** 3.2  
**Document Date:** October 2025  
**Manufacturer:** OkTank Heavy Industries  
**Serial Number Range:** 0001-9999

---

## ⚠️ SAFETY WARNINGS

### DANGER
- **NEVER** operate this machine without proper training and certification
- **ALWAYS** perform pre-operation safety checks
- **IMMEDIATELY** shut down if critical alarms activate (RED indicators)
- **DO NOT** bypass safety systems or interlocks

### WARNING
- Operating this equipment improperly can result in serious injury or death
- Read and understand this manual completely before operation
- Wear appropriate personal protective equipment (PPE) at all times
- Maintain safe distances from overhead power lines (minimum 10 meters)

### CAUTION
- Unauthorized modifications void warranty and may create hazards
- Use only OkTank-approved replacement parts
- Follow all local regulations and site-specific safety requirements

---

## Table of Contents

### Section 1: Introduction and Specifications
1.1 About This Manual  
1.2 Machine Overview  
1.3 Technical Specifications  
1.4 System Architecture  

### Section 2: Safety and Pre-Operation
2.1 Safety Guidelines  
2.2 Personal Protective Equipment  
2.3 Pre-Operation Inspection Checklist  
2.4 Starting and Shutdown Procedures  

### Section 3: Engine System
3.1 Engine Overview  
3.2 Engine Monitoring and Gauges  
3.3 Engine Diagnostic Codes (E##)  
3.4 Engine Troubleshooting Procedures  

### Section 4: Oil System
4.1 Engine Oil System Overview  
4.2 Oil Monitoring and Maintenance  
4.3 Oil System Diagnostic Codes (O##)  
4.4 Oil System Troubleshooting  

### Section 5: Coolant System
5.1 Cooling System Overview  
5.2 Coolant Monitoring and Maintenance  
5.3 Coolant System Diagnostic Codes (C##)  
5.4 Coolant System Troubleshooting  

### Section 6: Fuel System
6.1 Fuel System Overview  
6.2 Fuel Monitoring and Management  
6.3 Fuel System Diagnostic Codes (F##)  
6.4 Fuel System Troubleshooting  

### Section 7: Hydraulic System
7.1 Hydraulic System Overview  
7.2 Hydraulic Components and Operation  
7.3 Hydraulic System Diagnostic Codes (H##)  
7.4 Hydraulic System Troubleshooting  

### Section 8: Track System
8.1 Track System Overview  
8.2 Track Operation and Adjustment  
8.3 Track System Diagnostic Codes (T##)  
8.4 Track System Troubleshooting  

### Section 9: Maintenance
9.1 Maintenance Schedule  
9.2 Routine Maintenance Procedures  
9.3 Lubrication Points  
9.4 Service Records  

### Section 10: Diagnostic System
10.1 Diagnostic Display Overview  
10.2 Code Priority and Response Matrix  
10.3 Multi-System Failure Scenarios  
10.4 Emergency Procedures  

### Appendices
A. Diagnostic Code Quick Reference  
B. Fluid Specifications  
C. Torque Specifications  
D. Wiring Diagrams  
E. Warranty Information  

---

## Section 1: Introduction and Specifications

### 1.1 About This Manual

This operator's manual provides comprehensive information for the safe operation, maintenance, and troubleshooting of the OkTank-3000 Series hydraulic excavator. This manual is intended for:

- **Certified Operators**: Daily operation and basic troubleshooting
- **Maintenance Technicians**: Routine service and diagnostics
- **Service Engineers**: Advanced diagnostics and repairs

**Important Notes:**
- Keep this manual in the operator's cab at all times
- Review safety sections before each shift
- Refer to diagnostic codes immediately when alarms activate
- Contact OkTank Technical Support for issues not covered in this manual

**Technical Support:**
- Phone: 1-800-OKTANK-3 (1-800-658-2653)
- Email: support@oktank-industries.com
- Web: www.oktank-industries.com/support

### 1.2 Machine Overview

The OkTank-3000 is a heavy-duty hydraulic excavator designed for demanding construction, mining, and earthmoving applications. Key features include:

**Design Philosophy:**
- Robust construction for extended service life
- Advanced diagnostic system for predictive maintenance
- Operator-focused ergonomics and visibility
- Fuel-efficient engine with emissions compliance

**Primary Applications:**
- Excavation and trenching
- Material handling and loading
- Demolition and site preparation
- Mining and quarry operations

**Key Components:**
1. **Diesel Engine**: 6-cylinder turbocharged diesel, 250 HP
2. **Hydraulic System**: Variable displacement pumps, 3000 PSI operating pressure
3. **Track System**: Heavy-duty undercarriage with adjustable tension
4. **Operator Cab**: Climate-controlled with 360° visibility
5. **Diagnostic System**: Real-time monitoring with predictive alerts

### 1.3 Technical Specifications

#### Engine Specifications
| Parameter | Specification |
|-----------|---------------|
| **Model** | OkTank D6-250T |
| **Type** | 6-cylinder, 4-stroke diesel, turbocharged |
| **Displacement** | 7.8 liters (476 cu in) |
| **Rated Power** | 250 HP @ 2000 RPM |
| **Maximum Torque** | 950 Nm @ 1400 RPM |
| **Idle Speed** | 700-800 RPM |
| **Operating Range** | 1200-2200 RPM |
| **Maximum RPM** | 2400 RPM (governed) |
| **Fuel System** | Common rail direct injection |
| **Emissions** | Tier 4 Final / Stage V compliant |

#### Engine Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **Temperature** | 80-90°C | 90-95°C | >95°C |
| **Oil Pressure** | 40-55 PSI | 30-35 PSI | <30 PSI |
| **RPM (Loaded)** | 1400-2000 | <1200 or >2200 | <1000 or >2400 |

#### Oil System Specifications
| Parameter | Specification |
|-----------|---------------|
| **Oil Capacity** | 28 liters (7.4 gallons) |
| **Oil Type** | SAE 15W-40 diesel engine oil |
| **API Rating** | CI-4 or higher |
| **Oil Filter** | OkTank P/N: OF-3000-HD |
| **Change Interval** | 250 operating hours |

#### Oil System Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **Temperature** | 85-105°C | 105-110°C | >110°C |
| **Pressure** | 40-55 PSI | 30-35 PSI | <30 PSI |
| **Level** | 80-100% | 70-75% | <70% |

#### Coolant System Specifications
| Parameter | Specification |
|-----------|---------------|
| **Coolant Capacity** | 45 liters (11.9 gallons) |
| **Coolant Type** | Ethylene glycol, 50/50 mix |
| **Freeze Protection** | -37°C (-35°F) |
| **Boiling Point** | 129°C (264°F) at 15 PSI |
| **Change Interval** | 2000 operating hours or 2 years |

#### Coolant System Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **Temperature** | 75-88°C | 88-92°C | >92°C |
| **Level** | 75-100% | 65-70% | <65% |
| **System Pressure** | 10-15 PSI | 5-8 PSI | <5 PSI |

#### Fuel System Specifications
| Parameter | Specification |
|-----------|---------------|
| **Fuel Tank Capacity** | 380 liters (100 gallons) |
| **Fuel Type** | Ultra-low sulfur diesel (ULSD) |
| **Cetane Rating** | Minimum 45 |
| **Fuel Filter** | OkTank P/N: FF-3000-10M |
| **Water Separator** | OkTank P/N: WS-3000 |
| **Filter Change Interval** | 500 operating hours |

#### Fuel System Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **Fuel Level** | 30-100% | 20-30% | <20% |
| **Consumption (Idle)** | 3-5 L/h | N/A | N/A |
| **Consumption (Normal)** | 10-14 L/h | 14-16 L/h | >16 L/h |
| **Consumption (Heavy)** | 14-18 L/h | 18-20 L/h | >20 L/h |

#### Hydraulic System Specifications
| Parameter | Specification |
|-----------|---------------|
| **System Type** | Load-sensing variable displacement |
| **Main Pumps** | Dual tandem piston pumps |
| **Pump Displacement** | 2 × 140 cc/rev |
| **Operating Pressure** | 2800-3000 PSI |
| **Maximum Pressure** | 3300 PSI (relief valve setting) |
| **Hydraulic Fluid Capacity** | 280 liters (74 gallons) |
| **Fluid Type** | ISO VG 46 hydraulic oil |
| **Filter Rating** | 10 micron absolute |
| **Change Interval** | 1000 operating hours |

#### Hydraulic System Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **System Pressure** | 2700-3000 PSI | 2500-2700 PSI | <2500 PSI |
| **Pump Pressure** | 2600-3000 PSI | 2200-2600 PSI | <2200 PSI |
| **Fluid Temperature** | 50-80°C | 80-85°C | >85°C |
| **Fluid Level** | 80-100% | 70-75% | <70% |
| **Pump RPM** | 1400-1900 | 1000-1400 | <1000 |

#### Track System Specifications
| Parameter | Specification |
|-----------|---------------|
| **Track Type** | Steel link with rubber pads |
| **Track Width** | 600 mm (23.6 inches) |
| **Ground Contact Length** | 3850 mm (151.6 inches) |
| **Track Gauge** | 2450 mm (96.5 inches) |
| **Ground Pressure** | 0.52 kg/cm² (7.4 PSI) |
| **Travel Speed (Low)** | 0-3.5 km/h |
| **Travel Speed (High)** | 3.5-5.2 km/h |
| **Gradeability** | 35° (70%) |

#### Track System Operating Parameters
| Parameter | Normal Range | Warning Threshold | Critical Threshold |
|-----------|--------------|-------------------|-------------------|
| **Track Speed** | 0-5.0 km/h | 5.0-5.5 km/h | >5.5 km/h |
| **Track Tension** | 60-70 kN | 50-55 kN or 75-80 kN | <50 kN or >80 kN |
| **Speed Mismatch (L-R)** | <0.3 km/h | 0.3-0.5 km/h | >0.5 km/h |
| **Tension Imbalance (L-R)** | <5 kN | 5-10 kN | >10 kN |

#### Machine Dimensions and Weights
| Parameter | Specification |
|-----------|---------------|
| **Operating Weight** | 32,500 kg (71,650 lbs) |
| **Transport Weight** | 30,800 kg (67,900 lbs) |
| **Overall Length** | 10,850 mm (35.6 ft) |
| **Overall Width** | 3,190 mm (10.5 ft) |
| **Overall Height** | 3,250 mm (10.7 ft) |
| **Tail Swing Radius** | 3,450 mm (11.3 ft) |
| **Ground Clearance** | 480 mm (18.9 inches) |

#### Performance Specifications
| Parameter | Specification |
|-----------|---------------|
| **Bucket Capacity** | 1.4-1.8 m³ (1.8-2.4 yd³) |
| **Digging Depth** | 7,200 mm (23.6 ft) |
| **Digging Reach** | 10,500 mm (34.4 ft) |
| **Digging Force (Bucket)** | 185 kN (41,600 lbf) |
| **Digging Force (Arm)** | 135 kN (30,300 lbf) |
| **Lifting Capacity (@ 3m)** | 12,500 kg (27,600 lbs) |
| **Swing Speed** | 11.5 RPM |
| **Swing Torque** | 95 kN·m |

### 1.4 System Architecture

The OkTank-3000 features an integrated monitoring and diagnostic system that continuously tracks the performance of all major subsystems:

#### Primary Systems
1. **Engine System**
   - Main power plant
   - Monitors: RPM, temperature, operating hours
   - Diagnostic codes: E01-E99

2. **Oil System**
   - Engine lubrication
   - Monitors: temperature, pressure, level
   - Diagnostic codes: O01-O99

3. **Coolant System**
   - Engine cooling
   - Monitors: temperature, level, alarms
   - Diagnostic codes: C01-C99

4. **Fuel System**
   - Fuel delivery and management
   - Monitors: level, consumption rate
   - Diagnostic codes: F01-F99

5. **Hydraulic System**
   - Work implement power
   - Monitors: system pressure, pump pressure/RPM, fluid temp/level
   - Diagnostic codes: H01-H99

6. **Track System**
   - Machine mobility
   - Monitors: left/right speed, left/right tension
   - Diagnostic codes: T01-T99

#### Diagnostic System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  OPERATOR DISPLAY                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │  Gauges  │  │  Alarms  │  │   Codes  │             │
│  └──────────┘  └──────────┘  └──────────┘             │
└─────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│            ELECTRONIC CONTROL MODULE (ECM)               │
│  • Real-time sensor monitoring                          │
│  • Diagnostic code generation                           │
│  • Data logging and trending                            │
│  • Alarm prioritization                                 │
└─────────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   ENGINE     │  │  HYDRAULIC   │  │    TRACK     │
│   SENSORS    │  │   SENSORS    │  │   SENSORS    │
│              │  │              │  │              │
│ • RPM        │  │ • Pressure   │  │ • Speed      │
│ • Temp       │  │ • Temp       │  │ • Tension    │
│ • Oil Press  │  │ • Level      │  │              │
│ • Oil Temp   │  │ • Pump RPM   │  │              │
│ • Oil Level  │  │              │  │              │
│ • Coolant T  │  │              │  │              │
│ • Coolant L  │  │              │  │              │
│ • Fuel Level │  │              │  │              │
│ • Fuel Rate  │  │              │  │              │
└──────────────┘  └──────────────┘  └──────────────┘
```

#### Diagnostic Code Format

All diagnostic codes follow a standardized three-character format:

**[LETTER][NUMBER][NUMBER]**

- **Letter**: System identifier (E, O, C, F, H, T, S)
- **First Number**: Category (0-9)
- **Second Number**: Specific condition (0-9)

**Example:** `E44` = Engine (E) Temperature (4x) Critical High (x4)

#### Severity Levels

| Level | Color | Action Required | Examples |
|-------|-------|-----------------|----------|
| **Info** | Blue | Monitor, note for maintenance | E11 (Maintenance Due) |
| **Warning** | Yellow | Reduce load, monitor closely | E43 (Engine Temp High) |
| **Alert** | Orange | Complete task, then service | F22 (Fuel Critical Low) |
| **Critical** | Red | Stop immediately, investigate | O22 (Oil Pressure Critical) |

---

## Section 2: Safety and Pre-Operation

### 2.1 Safety Guidelines

#### General Safety Rules

**BEFORE OPERATION:**
1. Complete all required operator training and certification
2. Read and understand this entire manual
3. Inspect the machine for damage or leaks
4. Ensure all guards and shields are in place
5. Check that all safety devices are functional
6. Verify adequate lighting for the work area
7. Identify and mark underground utilities
8. Establish communication protocols with ground personnel

**DURING OPERATION:**
1. Always wear seat belt when operating
2. Keep hands and feet inside the cab
3. Never allow riders in the cab or on the machine
4. Maintain awareness of surroundings at all times
5. Use horn when starting engine or moving machine
6. Operate at safe speeds for conditions
7. Never exceed machine rated capacities
8. Stop immediately if unusual sounds, vibrations, or alarms occur

**AFTER OPERATION:**
1. Park on level ground whenever possible
2. Lower bucket to ground
3. Engage parking brake
4. Allow engine to idle for 3-5 minutes before shutdown
5. Turn off all electrical systems
6. Remove key and secure cab
7. Complete daily inspection report

#### Specific Hazards

**CRUSHING HAZARDS:**
- Never work under raised implements without proper blocking
- Keep clear of swing radius during operation
- Maintain safe distance from machine during movement
- Never place any body part between moving components

**HYDRAULIC HAZARDS:**
- Hydraulic fluid under pressure can penetrate skin
- Never check for leaks with hands - use cardboard
- Relieve all hydraulic pressure before maintenance
- Wear safety glasses when working on hydraulic systems

**ELECTRICAL HAZARDS:**
- Maintain 10-meter minimum clearance from power lines
- Assume all overhead lines are energized
- If contact occurs, stay in cab and call for help
- Never attempt to exit machine if in contact with power lines

**FIRE HAZARDS:**
- Keep engine compartment clean and free of debris
- Check for fuel and oil leaks daily
- Keep fire extinguisher accessible and serviced
- Know location of emergency fuel shutoff
- Never smoke while refueling

**ENVIRONMENTAL HAZARDS:**
- Check ground stability before operating
- Be aware of underground utilities
- Watch for unstable slopes or trenches
- Avoid soft or marshy ground
- Never operate near cliff edges

### 2.2 Personal Protective Equipment (PPE)

#### Required PPE

**MINIMUM REQUIREMENTS:**
- Hard hat (ANSI Z89.1 Type I, Class C minimum)
- Safety glasses with side shields (ANSI Z87.1)
- Steel-toed safety boots (ANSI Z41)
- High-visibility vest or clothing (ANSI 107)
- Hearing protection when noise exceeds 85 dBA

**ADDITIONAL PPE (as required):**
- Gloves (cut-resistant for maintenance)
- Respirator (for dusty conditions)
- Face shield (for grinding or cutting operations)
- Fall protection (when working at heights)

### 2.3 Pre-Operation Inspection Checklist

Perform this inspection at the start of each shift. Report and repair any deficiencies before operating.

#### Visual Inspection (Walk-Around)

**GENERAL:**
- [ ] Check for fluid leaks (oil, coolant, hydraulic, fuel)
- [ ] Inspect for damaged or missing guards
- [ ] Check for loose or missing bolts
- [ ] Verify all decals and warnings are legible
- [ ] Check for debris accumulation in engine compartment

**UNDERCARRIAGE:**
- [ ] Inspect tracks for damage, wear, or missing pads
- [ ] Check track tension (should have 30-50mm sag)
- [ ] Examine rollers and idlers for damage
- [ ] Inspect sprockets for wear
- [ ] Check for mud or debris buildup

**HYDRAULIC SYSTEM:**
- [ ] Inspect all hydraulic hoses for damage or wear
- [ ] Check hydraulic cylinders for leaks
- [ ] Verify hydraulic fittings are tight
- [ ] Inspect bucket and attachment for cracks or damage
- [ ] Check pins and bushings for wear

**ENGINE COMPARTMENT:**
- [ ] Check engine oil level (dipstick)
- [ ] Verify coolant level in expansion tank
- [ ] Inspect air filter condition
- [ ] Check fan belt tension and condition
- [ ] Verify battery connections are clean and tight
- [ ] Check fuel level

#### Functional Checks (In Cab)

**BEFORE STARTING:**
- [ ] Adjust seat and mirrors for optimal visibility
- [ ] Fasten seat belt
- [ ] Check that all controls return to neutral
- [ ] Verify parking brake is engaged
- [ ] Test horn operation

**AFTER STARTING:**
- [ ] Allow engine to warm up (3-5 minutes)
- [ ] Check all gauges for normal readings
- [ ] Verify no warning lights or alarms are active
- [ ] Test all hydraulic functions (boom, arm, bucket, swing)
- [ ] Test travel controls (forward, reverse, steering)
- [ ] Check brake operation
- [ ] Test backup alarm

**GAUGE READINGS (Normal Operating Range):**
- Engine Temperature: 80-90°C
- Oil Pressure: 40-55 PSI
- Hydraulic Pressure: 2700-3000 PSI
- Fuel Level: Above 30%
- Battery Voltage: 13.5-14.5V (engine running)

### 2.4 Starting and Shutdown Procedures

#### Cold Start Procedure

1. **Pre-Start Checks:**
   - Complete pre-operation inspection
   - Ensure all controls are in neutral
   - Engage parking brake
   - Fasten seat belt

2. **Starting Sequence:**
   - Turn key to ON position (do not start)
   - Wait for glow plug indicator (if equipped) - approximately 10 seconds
   - Observe gauge self-test
   - Turn key to START position
   - Release key when engine starts
   - **DO NOT** crank for more than 15 seconds
   - If engine doesn't start, wait 30 seconds before retry

3. **Warm-Up Period:**
   - Allow engine to idle for 3-5 minutes
   - Monitor gauges for normal readings
   - Check for unusual sounds or vibrations
   - Verify no warning lights remain illuminated
   - **DO NOT** operate under load until oil pressure stabilizes

4. **System Check:**
   - Test all hydraulic functions at low speed
   - Verify smooth operation of all controls
   - Check for hydraulic leaks
   - Test travel controls
   - Verify backup alarm is functioning

#### Normal Shutdown Procedure

1. **Pre-Shutdown:**
   - Park on level ground
   - Lower bucket to ground
   - Return all controls to neutral
   - Engage parking brake

2. **Cool-Down Period:**
   - Allow engine to idle for 3-5 minutes
   - This allows turbocharger to cool gradually
   - Monitor gauges during cool-down
   - **NEVER** shut down immediately after heavy work

3. **Shutdown Sequence:**
   - Turn key to OFF position
   - Remove key from ignition
   - Turn off all electrical accessories
   - Exit cab and lock door
   - Complete daily inspection report

#### Emergency Shutdown Procedure

**Use only in emergency situations:**

1. **Immediate Shutdown:**
   - Press emergency stop button (if equipped), OR
   - Turn key to OFF position immediately
   - Engage parking brake
   - Lower bucket if safe to do so

2. **Emergency Conditions Requiring Immediate Shutdown:**
   - Engine overheat (>95°C)
   - Loss of oil pressure (<30 PSI)
   - Fire or smoke
   - Unusual noises or vibrations
   - Loss of steering or brake control
   - Multiple critical alarms

3. **After Emergency Shutdown:**
   - Do not restart until problem is identified and corrected
   - Tag machine "OUT OF SERVICE"
   - Notify supervisor and maintenance immediately
   - Document the incident

---

## Section 3: Engine System

### 3.1 Engine Overview

The OkTank-3000 is powered by a 6-cylinder, turbocharged diesel engine designed for heavy-duty applications. The engine management system continuously monitors critical parameters and generates diagnostic codes when conditions deviate from normal operating ranges.

#### Engine Components

**PRIMARY COMPONENTS:**
1. **Engine Block**: Cast iron, 6-cylinder inline configuration
2. **Turbocharger**: Variable geometry for improved efficiency
3. **Fuel System**: Common rail direct injection
4. **Cooling System**: Liquid-cooled with thermostat control
5. **Lubrication System**: Full-flow filtration with bypass
6. **Air Intake**: Dual-stage air filtration
7. **Exhaust System**: Diesel particulate filter (DPF) and SCR

**MONITORED PARAMETERS:**
- Engine RPM (revolutions per minute)
- Engine temperature
- Operating hours (maintenance tracking)
- Diagnostic codes (fault detection)

### 3.2 Engine Monitoring and Gauges

#### Engine RPM Gauge

**NORMAL OPERATING RANGES:**
- **Idle**: 700-800 RPM
- **Light Work**: 1200-1600 RPM
- **Normal Work**: 1600-2000 RPM
- **Heavy Work**: 1800-2200 RPM
- **Maximum**: 2400 RPM (governed)

**GAUGE INDICATORS:**
- **Green Zone**: 1200-2000 RPM (optimal efficiency)
- **Yellow Zone**: 2000-2200 RPM (acceptable for heavy loads)
- **Red Zone**: >2200 RPM (reduce load immediately)

**OPERATOR ACTIONS:**
- Match engine speed to work requirements
- Avoid prolonged operation at idle or maximum RPM
- Use throttle control to optimize fuel efficiency
- Reduce RPM if engine temperature rises

#### Engine Temperature Gauge

**NORMAL OPERATING RANGE:**
- **Optimal**: 80-90°C (176-194°F)
- **Acceptable**: 75-92°C (167-198°F)

**GAUGE INDICATORS:**
- **Blue Zone**: <75°C (engine not warmed up)
- **Green Zone**: 75-90°C (normal operation)
- **Yellow Zone**: 90-95°C (monitor closely)
- **Red Zone**: >95°C (critical - stop immediately)

**OPERATOR ACTIONS:**
- Allow proper warm-up before loading engine
- Monitor temperature during heavy work
- Reduce load if temperature enters yellow zone
- Stop immediately if temperature reaches red zone

#### Operating Hours Meter

**PURPOSE:**
- Tracks total engine operating time
- Triggers maintenance interval reminders
- Provides data for service scheduling

**MAINTENANCE INTERVALS:**
- **250 Hours**: Oil and filter change
- **500 Hours**: Full service inspection
- **1000 Hours**: Major service
- **2000 Hours**: Overhaul inspection

### 3.3 Engine Diagnostic Codes (E##)

The engine system generates diagnostic codes in the E## series. Codes are organized by parameter type and severity.

#### E01-E09: Engine RPM Issues

##### E01 - Engine RPM Sensor Error
**Description:** RPM reading is invalid or erratic  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty RPM sensor
- Damaged sensor wiring
- Loose electrical connections
- ECM communication error

**Troubleshooting Steps:**
1. Check sensor wiring for damage or loose connections
2. Inspect sensor mounting for security
3. Clean sensor and target wheel of debris
4. Test sensor resistance (should be 800-1200 ohms)
5. Check ECM connector for corrosion
6. If problem persists, replace RPM sensor

**Operator Action:**
- Monitor engine operation closely
- Avoid heavy loads until repaired
- Schedule service as soon as possible

##### E02 - Engine RPM Below Minimum
**Description:** RPM < 700 (below idle threshold)  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Low idle speed setting
- Fuel delivery problem
- Air in fuel system
- Clogged fuel filter
- Weak fuel pump

**Troubleshooting Steps:**
1. Check idle speed adjustment
2. Inspect fuel level and quality
3. Check for air leaks in fuel system
4. Replace fuel filter if due
5. Test fuel pump pressure (should be 45-55 PSI)
6. Bleed air from fuel system if necessary

**Operator Action:**
- Increase throttle to raise RPM
- Check fuel level
- If RPM won't increase, stop and investigate

##### E03 - Engine RPM Low at Load
**Description:** RPM < 1200 when under load  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Insufficient throttle input
- Engine overloaded
- Fuel delivery restriction
- Turbocharger malfunction
- Air filter restriction

**Troubleshooting Steps:**
1. Verify throttle control is at appropriate setting
2. Reduce machine load and observe RPM response
3. Check air filter restriction indicator
4. Inspect turbocharger for damage or leaks
5. Test fuel system pressure
6. Check for exhaust restrictions

**Operator Action:**
- Reduce work load
- Increase throttle setting
- Check air filter indicator
- If problem persists, schedule service

##### E04 - Engine RPM Erratic
**Description:** RPM fluctuates >200 RPM/second  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fuel quality issues
- Air in fuel system
- Faulty fuel injectors
- Governor malfunction
- Electrical interference

**Troubleshooting Steps:**
1. Check fuel quality and contamination
2. Inspect fuel system for air leaks
3. Test fuel injectors for proper operation
4. Check governor linkage for binding
5. Inspect electrical connections for interference
6. Verify ECM software is current

**Operator Action:**
- Reduce engine load
- Monitor for worsening condition
- Stop if RPM becomes unstable
- Schedule immediate service

##### E05 - Engine RPM High Warning
**Description:** RPM > 2200 (above normal max)  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Excessive throttle input
- Governor malfunction
- Stuck throttle linkage
- ECM programming error

**Troubleshooting Steps:**
1. Reduce throttle immediately
2. Check throttle linkage for binding or damage
3. Test governor operation
4. Inspect throttle cable for proper routing
5. Verify ECM settings are correct

**Operator Action:**
- Reduce throttle immediately
- Avoid high RPM operation
- Schedule service to check governor

##### E06 - Engine RPM Critical High
**Description:** RPM > 2400 (overspeed)  
**Severity:** Critical (Red)  
**Possible Causes:**
- Governor failure
- Stuck throttle
- Runaway engine condition
- ECM failure

**Troubleshooting Steps:**
1. **IMMEDIATELY** reduce throttle to idle
2. If RPM doesn't decrease, shut down engine
3. Inspect throttle linkage for stuck condition
4. Check governor for mechanical failure
5. **DO NOT RESTART** until problem is corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Reduce throttle to idle
- If RPM remains high, perform emergency shutdown
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### E07 - Engine RPM Zero with Key On
**Description:** Engine not running but should be  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Engine stalled
- Fuel system problem
- Starting system failure
- Safety interlock activated

**Troubleshooting Steps:**
1. Verify key is in ON position
2. Check fuel level
3. Attempt to restart following proper procedure
4. Check for tripped safety interlocks
5. Inspect starting system components

**Operator Action:**
- Attempt restart following cold start procedure
- If engine won't start after 3 attempts, stop
- Check for diagnostic codes
- Contact maintenance if problem persists

##### E08 - Engine Stall Detected
**Description:** RPM drops to 0 unexpectedly  
**Severity:** Critical (Red)  
**Possible Causes:**
- Fuel starvation
- Engine overload
- Mechanical failure
- Electrical system failure

**Troubleshooting Steps:**
1. Check fuel level immediately
2. Inspect for fuel leaks
3. Verify electrical connections
4. Check for unusual sounds before stall
5. Attempt restart only if no mechanical damage suspected

**Operator Action:**
- **DO NOT** attempt immediate restart
- Check for fuel leaks or other hazards
- Investigate cause before restarting
- If cause unknown, contact maintenance

##### E09 - Engine Speed Control Failure
**Description:** Unable to maintain target RPM  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Governor malfunction
- Throttle control problem
- ECM communication error
- Sensor failure

**Troubleshooting Steps:**
1. Test throttle control response
2. Check governor linkage operation
3. Inspect electrical connections to ECM
4. Verify sensor inputs are valid
5. Check for ECM fault codes

**Operator Action:**
- Operate in manual throttle mode if available
- Avoid automatic functions
- Reduce work load
- Schedule service promptly

---

*Continued in next section...*

#### E40-E49: Engine Temperature Issues

##### E40 - Engine Temp Sensor Error
**Description:** Temperature reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty temperature sensor
- Damaged sensor wiring
- Corroded electrical connections
- ECM communication fault

**Troubleshooting Steps:**
1. Check sensor wiring for damage or chafing
2. Inspect electrical connector for corrosion
3. Test sensor resistance at various temperatures
4. Verify ECM ground connections
5. Replace sensor if readings are inconsistent

**Operator Action:**
- Monitor engine for signs of overheating (steam, unusual sounds)
- Reduce work load as precaution
- Schedule sensor replacement

##### E41 - Engine Temp Below Normal
**Description:** Temp < 60°C after 10 min operation  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Thermostat stuck open
- Coolant temperature sensor error
- Ambient temperature extremely low
- Excessive cooling (oversized radiator)

**Troubleshooting Steps:**
1. Allow additional warm-up time
2. Check thermostat operation
3. Verify coolant level is correct
4. Test temperature sensor accuracy
5. Replace thermostat if stuck open

**Operator Action:**
- Allow longer warm-up period
- Avoid heavy loads until engine reaches operating temperature
- Monitor for proper warm-up in future operations

##### E42 - Engine Temp Rising Fast
**Description:** Temp increase >5°C in 30 seconds  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Cooling system restriction
- Low coolant level
- Faulty water pump
- Thermostat malfunction
- Heavy load with insufficient cooling

**Troubleshooting Steps:**
1. **IMMEDIATELY** reduce engine load
2. Check coolant level when engine cools
3. Inspect radiator for blockage or debris
4. Test water pump operation
5. Check thermostat for proper opening
6. Inspect cooling fan operation

**Operator Action:**
- Reduce engine load immediately
- Allow engine to idle and cool
- Monitor temperature closely
- If temperature continues rising, shut down

##### E43 - Engine Temp High Warning
**Description:** Temp 90-95°C  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Heavy work load
- High ambient temperature
- Cooling system partially restricted
- Low coolant level
- Slipping fan belt

**Troubleshooting Steps:**
1. Reduce engine load
2. Check coolant level (when cool)
3. Inspect radiator for debris or blockage
4. Check fan belt tension and condition
5. Verify cooling fan operation
6. Test thermostat operation

**Operator Action:**
- Reduce work load immediately
- Allow engine to idle and cool
- Check coolant level when safe
- If temperature doesn't decrease, shut down

##### E44 - Engine Temp Critical High
**Description:** Temp > 95°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Coolant system failure
- Severe coolant leak
- Water pump failure
- Blocked radiator
- Thermostat stuck closed

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY** - shut down engine
2. Allow engine to cool completely (30+ minutes)
3. Check for coolant leaks
4. Verify coolant level when cool
5. Inspect radiator for blockage
6. **DO NOT RESTART** until problem is corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Engage parking brake
- Lower bucket to ground
- Allow engine to cool completely
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### E45 - Engine Overheating Imminent
**Description:** Temp > 98°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Complete cooling system failure
- Major coolant leak
- Water pump seized
- Radiator completely blocked

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN** - turn key off immediately
2. Do not attempt to open radiator cap
3. Allow engine to cool for at least 1 hour
4. Inspect for steam or coolant leaks
5. Check for catastrophic failure signs
6. **DO NOT RESTART** - requires professional service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Evacuate area if steam present
- Allow extended cooling period
- Do not open cooling system
- Tag machine "OUT OF SERVICE - OVERHEATED"
- Contact maintenance immediately

##### E46 - Engine Temp Unstable
**Description:** Temp fluctuates >10°C rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Thermostat cycling erratically
- Air in cooling system
- Faulty temperature sensor
- Water pump cavitation
- Partially blocked coolant passages

**Troubleshooting Steps:**
1. Monitor temperature pattern
2. Check coolant level
3. Bleed air from cooling system
4. Test thermostat operation
5. Verify temperature sensor accuracy
6. Inspect water pump for proper operation

**Operator Action:**
- Reduce work load
- Monitor temperature closely
- Schedule service to diagnose cause
- Avoid heavy loads until repaired

##### E47 - Engine Cooling System Fault
**Description:** Temp rising despite low load  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Cooling system restriction
- Faulty water pump
- Thermostat stuck closed
- Radiator internal blockage
- Cooling fan not engaging

**Troubleshooting Steps:**
1. Reduce load and allow engine to idle
2. Verify cooling fan operation
3. Check coolant level
4. Inspect radiator for external blockage
5. Test water pump operation
6. Check thermostat operation

**Operator Action:**
- Stop work immediately
- Allow engine to idle
- Monitor temperature
- If temperature continues rising, shut down
- Schedule immediate service

#### E10-E19: Operating Hours Issues

##### E10 - Operating Hours Sensor Error
**Description:** Hours meter malfunction  
**Severity:** Info (Blue)  
**Possible Causes:**
- Hour meter failure
- ECM communication error
- Electrical connection problem
- Software glitch

**Troubleshooting Steps:**
1. Check electrical connections to hour meter
2. Verify ECM communication
3. Reset ECM if software glitch suspected
4. Replace hour meter if faulty
5. Update maintenance records manually

**Operator Action:**
- Note current hours reading
- Track hours manually until repaired
- Schedule service for hour meter repair

##### E11 - Maintenance Due - 250 Hours
**Description:** 250 hours since last service  
**Severity:** Info (Blue)  
**Maintenance Required:**
- Engine oil and filter change
- Fuel filter replacement
- Visual inspection of all systems
- Lubrication of all grease points

**Operator Action:**
- Schedule maintenance at end of shift
- Continue normal operation until service
- Note any unusual conditions for technician

##### E12 - Maintenance Due - 500 Hours
**Description:** 500 hours since last service  
**Severity:** Warning (Yellow)  
**Maintenance Required:**
- All 250-hour services
- Air filter replacement
- Hydraulic filter replacement
- Coolant system inspection
- Battery test and service
- Full system inspection

**Operator Action:**
- Schedule maintenance promptly
- Avoid heavy loads until serviced
- Complete operation log for technician

##### E13 - Maintenance Due - 1000 Hours
**Description:** 1000 hours since last service  
**Severity:** Warning (Yellow)  
**Maintenance Required:**
- All 500-hour services
- Hydraulic oil change
- Coolant replacement
- Valve adjustment
- Fuel system service
- Turbocharger inspection
- Track adjustment and inspection

**Operator Action:**
- Schedule major service immediately
- Reduce work intensity
- Prepare machine for extended service

##### E14 - Maintenance Overdue
**Description:** >1200 hours since last service  
**Severity:** Alert (Orange)  
**Maintenance Required:**
- Immediate comprehensive service
- All overdue maintenance items
- Detailed inspection for wear or damage

**Operator Action:**
- Schedule service immediately
- Operate only for essential tasks
- Monitor all systems closely
- Report any unusual conditions

##### E15 - Major Service Required
**Description:** 2000+ hours reached  
**Severity:** Alert (Orange)  
**Maintenance Required:**
- Complete overhaul inspection
- Engine compression test
- Hydraulic system analysis
- Structural inspection
- All wear components evaluation

**Operator Action:**
- Schedule major service/overhaul
- Plan for extended downtime
- Prepare detailed service history

### 3.4 Engine Troubleshooting Procedures

#### Quick Diagnostic Guide

**SYMPTOM: Engine Won't Start**

Possible Codes: E07, E08  
Check:
1. Fuel level - must be above 20%
2. Battery voltage - should be 12.5V minimum
3. Safety interlocks - all must be engaged properly
4. Glow plugs - allow proper warm-up time
5. Fuel shutoff - verify it's in RUN position

**SYMPTOM: Engine Runs Rough**

Possible Codes: E04, E09  
Check:
1. Fuel quality - drain and replace if contaminated
2. Air filter - replace if restricted
3. Fuel filter - replace if due or suspected clogged
4. Injectors - may need cleaning or replacement
5. Compression - test if problem persists

**SYMPTOM: Engine Overheats**

Possible Codes: E42, E43, E44, E45, E47  
Check:
1. Coolant level - top off if low
2. Radiator - clean external fins
3. Fan belt - adjust tension or replace
4. Thermostat - test and replace if stuck
5. Water pump - verify proper operation

**SYMPTOM: Low Power**

Possible Codes: E03, E05  
Check:
1. Air filter - replace if restricted
2. Fuel filter - replace if clogged
3. Turbocharger - inspect for damage or leaks
4. Exhaust - check for restrictions
5. Fuel quality - verify proper grade

**SYMPTOM: Excessive Smoke**

No specific code, but may accompany other issues  
Check:
1. Black smoke - air filter, injectors, turbocharger
2. Blue smoke - engine oil consumption, worn rings
3. White smoke - coolant leak, injector timing
4. Excessive smoke requires professional diagnosis

#### Engine Performance Optimization

**FUEL EFFICIENCY TIPS:**
1. Match engine speed to work requirements
2. Avoid excessive idling (>5 minutes)
3. Use economy mode when appropriate
4. Maintain proper tire/track tension
5. Keep air and fuel filters clean
6. Perform regular maintenance on schedule

**OPERATING BEST PRACTICES:**
1. Allow proper warm-up before loading
2. Avoid lugging engine (RPM too low for load)
3. Don't over-rev engine unnecessarily
4. Use smooth, controlled movements
5. Plan work to minimize idle time
6. Allow cool-down before shutdown

**PREVENTIVE MAINTENANCE:**
1. Check oil level daily
2. Monitor coolant level weekly
3. Inspect air filter weekly
4. Change oil every 250 hours
5. Replace filters on schedule
6. Keep engine compartment clean

---

*End of Section 3*

**Next:** Section 4 - Oil System

## Section 4: Oil System

### 4.1 Engine Oil System Overview

The engine oil system provides critical lubrication, cooling, and cleaning functions for the engine. The system uses a full-flow filtration design with bypass protection to ensure continuous oil flow even if the filter becomes restricted.

#### Oil System Components

**PRIMARY COMPONENTS:**
1. **Oil Pan (Sump)**: 28-liter capacity reservoir
2. **Oil Pump**: Gear-type, engine-driven
3. **Oil Filter**: Full-flow cartridge with bypass valve
4. **Oil Cooler**: Liquid-to-liquid heat exchanger
5. **Pressure Relief Valve**: Set at 75 PSI
6. **Oil Galleries**: Internal passages in engine block
7. **Dipstick**: Manual level checking

**MONITORED PARAMETERS:**
- Oil temperature (°C)
- Oil pressure (PSI)
- Oil level (%)

### 4.2 Oil Monitoring and Maintenance

#### Oil Temperature Gauge

**NORMAL OPERATING RANGE:**
- **Optimal**: 85-105°C (185-221°F)
- **Acceptable**: 80-110°C (176-230°F)

**GAUGE INDICATORS:**
- **Blue Zone**: <80°C (not warmed up)
- **Green Zone**: 80-105°C (normal operation)
- **Yellow Zone**: 105-110°C (monitor closely)
- **Red Zone**: >110°C (critical - stop immediately)

#### Oil Pressure Gauge

**NORMAL OPERATING RANGE:**
- **At Idle (700-800 RPM)**: 25-35 PSI
- **At Operating Speed (1400-2000 RPM)**: 40-55 PSI
- **Maximum**: 60 PSI

**GAUGE INDICATORS:**
- **Red Zone**: <30 PSI (critical low)
- **Green Zone**: 40-55 PSI (normal)
- **Yellow Zone**: 55-60 PSI (high)
- **Red Zone**: >60 PSI (critical high)

#### Oil Level Indicator

**NORMAL RANGE:**
- **Full**: 100%
- **Add**: 75%
- **Critical Low**: 70%

**CHECKING OIL LEVEL:**
1. Park on level ground
2. Shut down engine
3. Wait 5 minutes for oil to drain to pan
4. Remove dipstick and wipe clean
5. Reinsert dipstick fully
6. Remove and check level
7. Level should be between ADD and FULL marks

### 4.3 Oil System Diagnostic Codes (O##)

#### O40-O49: Oil Temperature Issues

##### O40 - Oil Temp Sensor Error
**Description:** Temperature reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty temperature sensor
- Damaged sensor wiring
- Corroded electrical connections
- ECM communication fault

**Troubleshooting Steps:**
1. Check sensor wiring for damage
2. Inspect electrical connector for corrosion
3. Test sensor resistance (should be 2000-3000 ohms at 20°C)
4. Verify ECM connections
5. Replace sensor if faulty

**Operator Action:**
- Monitor engine for signs of overheating
- Check oil level
- Reduce work load as precaution
- Schedule sensor replacement

##### O41 - Oil Temp Below Normal
**Description:** Temp < 70°C during operation  
**Severity:** Info (Blue)  
**Possible Causes:**
- Cold ambient temperature
- Short operating period
- Faulty temperature sensor
- Oil cooler stuck open

**Troubleshooting Steps:**
1. Allow longer warm-up period
2. Verify sensor accuracy
3. Check oil cooler thermostat operation
4. Monitor temperature trend

**Operator Action:**
- Allow extended warm-up
- Avoid heavy loads until oil warms
- Monitor for proper warm-up in future

##### O42 - Oil Temp High Warning
**Description:** Temp 105-110°C  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Heavy work load
- High ambient temperature
- Low oil level
- Oil cooler restriction
- Failing oil cooler

**Troubleshooting Steps:**
1. Reduce engine load
2. Check oil level
3. Inspect oil cooler for blockage
4. Verify oil cooler fan operation
5. Check for oil contamination

**Operator Action:**
- Reduce work load immediately
- Allow engine to idle and cool
- Check oil level when safe
- Monitor temperature closely

##### O43 - Oil Temp Critical High
**Description:** Temp > 110°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Severe oil cooler failure
- Very low oil level
- Oil pump failure
- Blocked oil passages

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY** - shut down engine
2. Allow engine to cool (30+ minutes)
3. Check oil level when cool
4. Inspect for oil leaks
5. **DO NOT RESTART** until problem corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Allow complete cooling
- Check oil level when cool
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### O44 - Oil Temp Rising Fast
**Description:** Temp increase >8°C in 1 minute  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Sudden heavy load
- Oil cooler failure
- Low oil level
- Oil pump malfunction

**Troubleshooting Steps:**
1. **IMMEDIATELY** reduce engine load
2. Monitor temperature trend
3. Check oil level
4. Inspect oil cooler operation
5. Verify oil pump is functioning

**Operator Action:**
- Reduce load immediately
- Allow engine to idle
- Monitor temperature
- If continues rising, shut down

##### O45 - Oil Cooling System Fault
**Description:** High temp despite low load  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Oil cooler blocked
- Oil cooler thermostat stuck closed
- Oil cooler fan not operating
- Low coolant affecting oil cooler

**Troubleshooting Steps:**
1. Reduce load and idle engine
2. Check oil cooler for external blockage
3. Verify oil cooler fan operation
4. Test oil cooler thermostat
5. Check engine coolant level

**Operator Action:**
- Stop work immediately
- Allow engine to idle
- Monitor temperature
- If doesn't improve, shut down
- Schedule immediate service

#### O20-O39, O50-O51: Oil Pressure Issues

##### O20 - Oil Pressure Sensor Error
**Description:** Pressure reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty pressure sensor
- Damaged sensor wiring
- Loose electrical connections
- Oil in electrical connector

**Troubleshooting Steps:**
1. Check sensor wiring for damage
2. Inspect electrical connector
3. Test sensor with known good gauge
4. Verify ECM connections
5. Replace sensor if faulty

**Operator Action:**
- Monitor engine for unusual sounds
- Check oil level immediately
- Reduce work load
- Schedule sensor replacement

##### O21 - Oil Pressure Low Warning
**Description:** Pressure 30-35 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Low oil level
- Worn oil pump
- Diluted or wrong viscosity oil
- Worn engine bearings
- Oil filter restriction

**Troubleshooting Steps:**
1. Check oil level immediately
2. Verify correct oil grade
3. Check oil filter for restriction
4. Inspect for oil leaks
5. Test oil pump pressure output

**Operator Action:**
- Check oil level immediately
- Add oil if low
- Reduce engine speed and load
- Monitor pressure closely
- Schedule service if persists

##### O22 - Oil Pressure Critical Low
**Description:** Pressure < 30 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Very low oil level
- Oil pump failure
- Major oil leak
- Severe engine bearing wear
- Blocked oil pickup screen

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY** - shut down engine
2. Check oil level
3. Inspect for major oil leaks
4. Check oil pump drive
5. **DO NOT RESTART** until corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Check oil level
- Look for oil leaks
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### O23 - Oil Pressure Very Low
**Description:** Pressure < 25 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Oil pump complete failure
- Catastrophic oil leak
- Seized oil pump
- Broken oil pump drive

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Do not attempt restart
3. Inspect for catastrophic failure
4. Check for oil on ground
5. Requires immediate professional service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not restart under any circumstances
- Inspect for oil leaks
- Tag machine "OUT OF SERVICE - NO OIL PRESSURE"
- Contact maintenance immediately

##### O24 - Oil Pressure Zero
**Description:** Pressure = 0 PSI with engine running  
**Severity:** Critical (Red)  
**Possible Causes:**
- Complete oil pump failure
- Oil pump drive shaft broken
- Massive oil leak
- Sensor completely failed

**Troubleshooting Steps:**
1. **IMMEDIATE EMERGENCY SHUTDOWN**
2. Verify sensor is actually failed (check oil level)
3. If oil level is normal, likely sensor failure
4. If oil level is low, major leak present
5. Requires immediate inspection

**Operator Action:**
- **IMMEDIATE SHUTDOWN**
- Do not run engine even briefly
- Check oil level when safe
- Inspect for major leaks
- Tag machine "OUT OF SERVICE - ZERO OIL PRESSURE"
- Contact maintenance immediately

##### O25 - Oil Pressure Fluctuating
**Description:** Pressure varies >10 PSI rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Aerated oil (air in system)
- Faulty pressure sensor
- Worn oil pump
- Intermittent oil pickup blockage
- Low oil level

**Troubleshooting Steps:**
1. Check oil level
2. Look for oil foaming
3. Test pressure sensor
4. Inspect oil pump operation
5. Check for air leaks in oil system

**Operator Action:**
- Check oil level immediately
- Reduce engine speed
- Monitor pressure pattern
- Schedule service promptly

##### O26 - Oil Pressure Drop Detected
**Description:** Sudden drop >15 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Sudden oil leak
- Oil filter bypass valve opened
- Oil pump failure beginning
- Oil line rupture

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check oil level
3. Inspect for new oil leaks
4. Check oil filter condition
5. Verify oil pump operation

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Check oil level
- Inspect for leaks
- Do not restart until cause found
- Contact maintenance

##### O50 - Oil Pressure High Warning
**Description:** Pressure > 60 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Cold oil (high viscosity)
- Pressure relief valve stuck
- Oil passage restriction
- Wrong oil viscosity

**Troubleshooting Steps:**
1. Allow oil to warm up
2. Verify correct oil grade
3. Test pressure relief valve
4. Check for oil passage blockage
5. Monitor pressure as engine warms

**Operator Action:**
- Allow extended warm-up
- Monitor pressure trend
- If persists when warm, reduce load
- Schedule service if doesn't normalize

##### O51 - Oil Pressure Critical High
**Description:** Pressure > 70 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pressure relief valve stuck closed
- Severe oil passage blockage
- Wrong oil grade (too heavy)

**Troubleshooting Steps:**
1. Reduce engine speed immediately
2. Allow engine to warm fully
3. If pressure remains high, shut down
4. Check oil grade
5. Test pressure relief valve

**Operator Action:**
- Reduce engine speed
- Monitor pressure closely
- If doesn't decrease, shut down
- Verify correct oil was used
- Contact maintenance

#### O60-O69: Oil Level Issues

##### O60 - Oil Level Sensor Error
**Description:** Level reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty level sensor
- Damaged sensor wiring
- Sensor contaminated with sludge
- ECM communication error

**Troubleshooting Steps:**
1. Check oil level manually with dipstick
2. Inspect sensor wiring
3. Clean sensor if accessible
4. Test sensor operation
5. Replace if faulty

**Operator Action:**
- Check oil level manually
- Monitor oil pressure gauge
- Track oil consumption manually
- Schedule sensor replacement

##### O61 - Oil Level Low Warning
**Description:** Level 70-75%  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Normal oil consumption
- Small oil leak
- Oil not added at last service
- Extended operation since last check

**Troubleshooting Steps:**
1. Verify level with dipstick
2. Inspect for oil leaks
3. Add oil to proper level
4. Monitor consumption rate
5. Check for external leaks

**Operator Action:**
- Check level with dipstick
- Add oil to FULL mark
- Inspect for leaks
- Monitor level daily

##### O62 - Oil Level Critical Low
**Description:** Level < 70%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Significant oil leak
- Excessive oil consumption
- Oil not checked regularly
- Major seal failure

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check level with dipstick
3. Inspect thoroughly for leaks
4. Add oil to proper level
5. Investigate cause of low level

**Operator Action:**
- **STOP IMMEDIATELY**
- Check oil level with dipstick
- Add oil if confirmed low
- Inspect for leaks
- Do not operate until level corrected
- Contact maintenance if leak found

##### O63 - Oil Level Very Low
**Description:** Level < 60%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Major oil leak
- Catastrophic seal failure
- Oil drain plug loose
- Severe engine damage

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Inspect for major oil leaks
3. Check oil drain plug
4. Look for oil on ground
5. Requires immediate service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not restart
- Inspect for major leaks
- Check ground for oil
- Tag machine "OUT OF SERVICE - LOW OIL"
- Contact maintenance immediately

##### O64 - Oil Level Dropping Fast
**Description:** Level drops >5% in 1 hour  
**Severity:** Critical (Red)  
**Possible Causes:**
- Active oil leak
- Seal failure in progress
- Cracked oil pan
- Loose oil line

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect entire engine for leaks
3. Check oil pan for damage
4. Inspect all oil lines and connections
5. Locate and repair leak

**Operator Action:**
- **STOP IMMEDIATELY**
- Inspect for active leaks
- Do not continue operation
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### O65 - Oil Leak Suspected
**Description:** Rapid level decrease detected  
**Severity:** Critical (Red)  
**Possible Causes:**
- Oil leak in progress
- Failed gasket or seal
- Damaged oil cooler
- Cracked engine component

**Troubleshooting Steps:**
1. Stop and inspect immediately
2. Check all visible oil lines
3. Inspect oil filter area
4. Check oil cooler for leaks
5. Look for oil on ground

**Operator Action:**
- Stop immediately
- Perform thorough inspection
- Do not operate until leak found and repaired
- Contact maintenance

##### O66 - Add Oil Required
**Description:** Level < 75% for extended period  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Oil not added when needed
- Gradual oil consumption
- Small persistent leak

**Troubleshooting Steps:**
1. Check oil level with dipstick
2. Add oil to FULL mark
3. Inspect for small leaks
4. Monitor consumption rate
5. Adjust checking frequency

**Operator Action:**
- Add oil to proper level
- Inspect for leaks
- Check level more frequently
- Note consumption rate

### 4.4 Oil System Troubleshooting

#### Quick Diagnostic Guide

**SYMPTOM: Low Oil Pressure**
Possible Codes: O21, O22, O23, O24, O26  
Check:
1. Oil level - add if low
2. Oil leaks - inspect entire engine
3. Oil filter - replace if restricted
4. Oil grade - verify correct viscosity
5. Oil pump - test operation

**SYMPTOM: High Oil Temperature**
Possible Codes: O42, O43, O44, O45  
Check:
1. Oil level - must be adequate
2. Oil cooler - clean external fins
3. Engine load - reduce if excessive
4. Oil grade - verify correct type
5. Coolant level - affects oil cooler

**SYMPTOM: Oil Consumption**
Possible Codes: O61, O62, O64, O66  
Check:
1. External leaks - inspect all seals
2. Oil level - check daily
3. Valve seals - may be worn
4. Piston rings - compression test
5. Turbocharger seals - inspect for oil

#### Oil System Maintenance

**DAILY CHECKS:**
- Check oil level with dipstick
- Inspect for oil leaks
- Monitor oil pressure gauge
- Check oil temperature

**WEEKLY CHECKS:**
- Detailed leak inspection
- Check oil consumption rate
- Inspect oil filter for leaks
- Check oil cooler condition

**250-HOUR SERVICE:**
- Change engine oil
- Replace oil filter
- Inspect oil cooler
- Check oil pump operation
- Clean oil pan magnetic plug

**OIL SPECIFICATIONS:**
- Grade: SAE 15W-40
- API Rating: CI-4 or higher
- Capacity: 28 liters (7.4 gallons)
- Change Interval: 250 hours

---

*End of Section 4*

**Next:** Section 5 - Coolant System

## Section 5: Coolant System

### 5.1 Cooling System Overview

The cooling system maintains optimal engine operating temperature through liquid cooling. The system uses a pressurized design with thermostat control to ensure rapid warm-up and stable operating temperatures.

#### Cooling System Components

**PRIMARY COMPONENTS:**
1. **Radiator**: Aluminum core with plastic tanks, 45-liter capacity
2. **Water Pump**: Centrifugal, belt-driven
3. **Thermostat**: Wax-pellet type, opens at 82°C
4. **Cooling Fan**: Hydraulically driven, variable speed
5. **Expansion Tank**: Pressurized reservoir with level sensor
6. **Radiator Cap**: 15 PSI pressure rating
7. **Hoses**: Reinforced rubber, high-temperature rated
8. **Temperature Sensors**: Dual sensors for redundancy

**MONITORED PARAMETERS:**
- Coolant temperature (°C)
- Coolant level (%)
- Low level alarm (boolean)
- High temperature alarm (boolean)

### 5.2 Coolant Monitoring and Maintenance

#### Coolant Temperature Gauge

**NORMAL OPERATING RANGE:**
- **Optimal**: 75-88°C (167-190°F)
- **Acceptable**: 70-92°C (158-198°F)

**GAUGE INDICATORS:**
- **Blue Zone**: <70°C (not warmed up)
- **Green Zone**: 75-88°C (normal operation)
- **Yellow Zone**: 88-92°C (monitor closely)
- **Red Zone**: >92°C (critical - stop immediately)

#### Coolant Level Indicator

**NORMAL RANGE:**
- **Full**: 100%
- **Add**: 70%
- **Critical Low**: 65%

**CHECKING COOLANT LEVEL:**
1. Park on level ground
2. Allow engine to cool (never check hot)
3. Check expansion tank level
4. Level should be between MIN and MAX marks
5. **NEVER** remove radiator cap when hot

### 5.3 Coolant System Diagnostic Codes (C##)

#### C40-C49: Coolant Temperature Issues

##### C40 - Coolant Temp Sensor Error
**Description:** Temperature reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty temperature sensor
- Damaged sensor wiring
- Corroded electrical connections
- Air in cooling system affecting sensor

**Troubleshooting Steps:**
1. Check sensor wiring for damage
2. Inspect electrical connector
3. Test sensor resistance at various temperatures
4. Bleed air from cooling system
5. Replace sensor if faulty

**Operator Action:**
- Monitor engine for overheating signs
- Check coolant level
- Reduce work load as precaution
- Schedule sensor replacement

##### C41 - Coolant Temp Below Normal
**Description:** Temp < 65°C during operation  
**Severity:** Info (Blue)  
**Possible Causes:**
- Thermostat stuck open
- Cold ambient temperature
- Faulty temperature sensor
- Overcooling condition

**Troubleshooting Steps:**
1. Allow extended warm-up period
2. Test thermostat operation
3. Verify sensor accuracy
4. Check for missing thermostat
5. Replace thermostat if stuck open

**Operator Action:**
- Allow longer warm-up period
- Avoid heavy loads until warmed up
- Monitor for proper warm-up
- Schedule thermostat check

##### C42 - Coolant Temp High Warning
**Description:** Temp 88-92°C  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Heavy work load
- High ambient temperature
- Low coolant level
- Radiator restriction
- Faulty thermostat

**Troubleshooting Steps:**
1. Reduce engine load immediately
2. Check coolant level (when cool)
3. Inspect radiator for blockage
4. Verify cooling fan operation
5. Test thermostat operation

**Operator Action:**
- Reduce work load immediately
- Allow engine to idle and cool
- Check coolant level when safe
- Monitor temperature closely

##### C43 - Coolant Temp Critical High
**Description:** Temp > 92°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Coolant system failure
- Severe coolant leak
- Thermostat stuck closed
- Water pump failure
- Blocked radiator

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY** - shut down engine
2. Allow engine to cool completely (30+ minutes)
3. Check for coolant leaks
4. Verify coolant level when cool
5. **DO NOT RESTART** until corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Allow complete cooling
- Check for leaks and steam
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### C44 - Coolant Temp Very High
**Description:** Temp > 95°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Complete cooling system failure
- Major coolant leak
- Water pump seized
- Radiator completely blocked
- Thermostat stuck closed

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Do not open cooling system
3. Allow extended cooling (1+ hour)
4. Inspect for catastrophic failure
5. Requires professional service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Evacuate if steam present
- Allow extended cooling
- Do not open radiator cap
- Tag machine "OUT OF SERVICE - OVERHEATED"
- Contact maintenance immediately

##### C45 - Coolant Temp Rising Fast
**Description:** Temp increase >5°C in 30 seconds  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Sudden cooling system restriction
- Low coolant level
- Water pump failure beginning
- Thermostat malfunction
- Cooling fan failure

**Troubleshooting Steps:**
1. **IMMEDIATELY** reduce engine load
2. Monitor temperature trend
3. Check coolant level
4. Verify cooling fan operation
5. Inspect for coolant leaks

**Operator Action:**
- Reduce load immediately
- Allow engine to idle
- Monitor temperature
- If continues rising, shut down

##### C46 - Coolant System Overheating
**Description:** Temp > 92°C for >1 minute  
**Severity:** Critical (Red)  
**Possible Causes:**
- Sustained cooling system failure
- Insufficient coolant
- Blocked coolant passages
- Failed water pump
- Collapsed radiator hose

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Shut down engine
3. Allow cooling period
4. Inspect entire cooling system
5. Check for collapsed hoses

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Allow complete cooling
- Inspect cooling system
- Do not restart until repaired
- Contact maintenance

##### C47 - Thermostat Malfunction Suspected
**Description:** Temp stuck or erratic  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Thermostat stuck partially open/closed
- Thermostat cycling erratically
- Failed thermostat
- Air in cooling system

**Troubleshooting Steps:**
1. Monitor temperature pattern
2. Test thermostat operation
3. Check for air in system
4. Bleed cooling system
5. Replace thermostat

**Operator Action:**
- Monitor temperature closely
- Reduce work load
- Avoid temperature extremes
- Schedule thermostat replacement

#### C60-C69: Coolant Level Issues

##### C60 - Coolant Level Sensor Error
**Description:** Level reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty level sensor
- Damaged sensor wiring
- Sensor contaminated
- Float stuck

**Troubleshooting Steps:**
1. Check coolant level visually
2. Inspect sensor wiring
3. Clean sensor float area
4. Test sensor operation
5. Replace if faulty

**Operator Action:**
- Check level visually in expansion tank
- Monitor temperature gauge
- Check level daily manually
- Schedule sensor replacement

##### C61 - Coolant Level Low Warning
**Description:** Level 65-70%  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Normal coolant loss
- Small coolant leak
- Coolant not added at service
- Evaporation

**Troubleshooting Steps:**
1. Verify level in expansion tank
2. Inspect for coolant leaks
3. Add coolant to proper level
4. Pressure test system
5. Monitor consumption rate

**Operator Action:**
- Check level in expansion tank
- Add coolant to MAX mark
- Inspect for leaks
- Monitor level daily

##### C62 - Coolant Level Critical Low
**Description:** Level < 65%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Significant coolant leak
- Blown head gasket
- Cracked engine block
- Radiator leak

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check level in expansion tank
3. Inspect thoroughly for leaks
4. Check for white exhaust smoke (head gasket)
5. Add coolant if no leaks visible

**Operator Action:**
- **STOP IMMEDIATELY**
- Check coolant level
- Inspect for leaks
- Add coolant if safe
- Do not operate until level corrected
- Contact maintenance if leak found

##### C63 - Coolant Level Very Low
**Description:** Level < 55%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Major coolant leak
- Catastrophic cooling system failure
- Blown head gasket
- Cracked cylinder head

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Inspect for major leaks
3. Check for coolant on ground
4. Look for steam
5. Requires immediate service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not restart
- Inspect for major leaks
- Check ground for coolant
- Tag machine "OUT OF SERVICE - LOW COOLANT"
- Contact maintenance immediately

##### C64 - Coolant Level Dropping Fast
**Description:** Level drops >5% in 30 minutes  
**Severity:** Critical (Red)  
**Possible Causes:**
- Active coolant leak
- Hose failure
- Radiator leak
- Water pump seal failure

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect entire cooling system
3. Check all hoses and connections
4. Inspect radiator for leaks
5. Check water pump for leaks

**Operator Action:**
- **STOP IMMEDIATELY**
- Inspect for active leaks
- Do not continue operation
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### C65 - Coolant Leak Suspected
**Description:** Rapid level decrease detected  
**Severity:** Critical (Red)  
**Possible Causes:**
- Coolant leak in progress
- Failed hose or clamp
- Radiator damage
- Water pump seal failure

**Troubleshooting Steps:**
1. Stop and inspect immediately
2. Check all visible hoses
3. Inspect radiator
4. Check water pump area
5. Look for coolant on ground

**Operator Action:**
- Stop immediately
- Perform thorough inspection
- Do not operate until leak found and repaired
- Contact maintenance

##### C66 - Add Coolant Required
**Description:** Level < 70% for extended period  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Coolant not added when needed
- Gradual coolant loss
- Small persistent leak

**Troubleshooting Steps:**
1. Check level in expansion tank
2. Add coolant to MAX mark
3. Inspect for small leaks
4. Monitor consumption rate
5. Pressure test if consumption high

**Operator Action:**
- Add coolant to proper level
- Inspect for leaks
- Check level more frequently
- Note consumption rate

##### C67 - Coolant System Pressure Loss
**Description:** Level low + temp high  
**Severity:** Critical (Red)  
**Possible Causes:**
- Radiator cap failure
- Major system leak
- Blown head gasket
- Cracked cylinder head

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Allow engine to cool
3. Test radiator cap pressure
4. Pressure test cooling system
5. Check for combustion gases in coolant

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Allow complete cooling
- Do not remove radiator cap
- Contact maintenance immediately

### 5.4 Coolant System Troubleshooting

#### Quick Diagnostic Guide

**SYMPTOM: Engine Overheating**
Possible Codes: C42, C43, C44, C45, C46  
Check:
1. Coolant level - add if low
2. Radiator - clean external fins
3. Cooling fan - verify operation
4. Thermostat - test operation
5. Water pump - check for leaks

**SYMPTOM: Low Coolant Level**
Possible Codes: C61, C62, C63, C64, C65  
Check:
1. External leaks - inspect all hoses
2. Radiator - check for leaks
3. Water pump - inspect seal
4. Head gasket - check for white smoke
5. Expansion tank - verify cap seals

**SYMPTOM: Slow Warm-Up**
Possible Codes: C41, C47  
Check:
1. Thermostat - may be stuck open
2. Temperature sensor - verify accuracy
3. Coolant level - must be adequate
4. Air in system - bleed if necessary

#### Coolant System Maintenance

**DAILY CHECKS:**
- Check coolant level in expansion tank
- Inspect for coolant leaks
- Monitor temperature gauge
- Check for white exhaust smoke

**WEEKLY CHECKS:**
- Detailed leak inspection
- Check radiator condition
- Inspect all hoses for cracks
- Check coolant color and condition

**500-HOUR SERVICE:**
- Pressure test cooling system
- Test radiator cap
- Inspect water pump
- Check thermostat operation
- Flush and inspect radiator

**2000-HOUR SERVICE:**
- Replace coolant
- Replace thermostat
- Replace all hoses
- Inspect water pump bearings
- Clean radiator internally

**COOLANT SPECIFICATIONS:**
- Type: Ethylene glycol, 50/50 mix
- Freeze Protection: -37°C (-35°F)
- Capacity: 45 liters (11.9 gallons)
- Change Interval: 2000 hours or 2 years

---

*End of Section 5*

**Next:** Section 6 - Fuel System

## Section 6: Fuel System

### 6.1 Fuel System Overview

The fuel system delivers clean, filtered diesel fuel to the engine's common rail injection system. The system includes multiple filtration stages and water separation to protect the high-pressure fuel injection components.

#### Fuel System Components

**PRIMARY COMPONENTS:**
1. **Fuel Tank**: 380-liter capacity with internal baffles
2. **Fuel Pump**: Electric lift pump, 45-55 PSI
3. **Primary Filter**: 30-micron water separator
4. **Secondary Filter**: 10-micron final filtration
5. **Fuel Cooler**: Maintains optimal fuel temperature
6. **High-Pressure Pump**: Common rail system, 1800-2000 bar
7. **Fuel Injectors**: Piezo-electric, 6 units
8. **Fuel Level Sensor**: Capacitive type

**MONITORED PARAMETERS:**
- Fuel level (%)
- Fuel consumption rate (L/h)

### 6.2 Fuel Monitoring and Management

#### Fuel Level Gauge

**FUEL LEVELS:**
- **Full**: 100% (380 liters)
- **3/4 Tank**: 75% (285 liters)
- **1/2 Tank**: 50% (190 liters)
- **1/4 Tank**: 25% (95 liters)
- **Reserve**: 20% (76 liters)

**GAUGE INDICATORS:**
- **Green Zone**: 30-100% (adequate fuel)
- **Yellow Zone**: 20-30% (refuel soon)
- **Red Zone**: <20% (refuel immediately)

#### Fuel Consumption Display

**TYPICAL CONSUMPTION RATES:**
- **Idle**: 3-5 L/h
- **Light Work**: 8-10 L/h
- **Normal Work**: 10-14 L/h
- **Heavy Work**: 14-18 L/h

**OPERATING RANGE:**
- **At Full Tank**: 19-38 hours (depending on work intensity)
- **At Reserve (20%)**: 4-8 hours

### 6.3 Fuel System Diagnostic Codes (F##)

#### F20-F29: Fuel Level Issues

##### F20 - Fuel Level Sensor Error
**Description:** Level reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty fuel level sensor
- Damaged sensor wiring
- Corroded electrical connections
- Sensor float stuck

**Troubleshooting Steps:**
1. Check sensor wiring for damage
2. Inspect electrical connector
3. Test sensor resistance at various levels
4. Check for debris in tank affecting float
5. Replace sensor if faulty

**Operator Action:**
- Track fuel manually by hours operated
- Refuel based on operating hours
- Schedule sensor replacement
- Keep fuel above 50% as precaution

##### F21 - Fuel Level Low Warning
**Description:** Level 20-30%  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Normal fuel consumption
- Fuel not added recently
- Higher than expected consumption

**Troubleshooting Steps:**
1. Verify level visually if possible
2. Calculate expected consumption
3. Check for fuel leaks
4. Monitor consumption rate

**Operator Action:**
- Plan to refuel soon
- Avoid remote work areas
- Monitor fuel gauge closely
- Refuel at next opportunity

##### F22 - Fuel Level Critical Low
**Description:** Level < 20%  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Extended operation without refueling
- Higher consumption than expected
- Fuel leak

**Troubleshooting Steps:**
1. Refuel immediately
2. Inspect for fuel leaks
3. Calculate actual consumption
4. Compare to expected consumption

**Operator Action:**
- Refuel immediately
- Do not start new tasks
- Return to refueling location
- Inspect for leaks during refueling

##### F23 - Fuel Level Very Low
**Description:** Level < 15%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Fuel critically low
- Risk of fuel starvation
- Possible fuel leak

**Troubleshooting Steps:**
1. Stop work immediately
2. Refuel as soon as possible
3. Inspect for fuel leaks
4. Check fuel consumption records

**Operator Action:**
- Stop work immediately
- Refuel before continuing
- Do not risk running out of fuel
- Inspect for leaks

##### F24 - Refuel Required Soon
**Description:** Level < 25%  
**Severity:** Info (Blue)  
**Possible Causes:**
- Normal fuel consumption
- Approaching refuel point

**Troubleshooting Steps:**
1. Plan refueling schedule
2. Calculate remaining operating time
3. Monitor consumption rate

**Operator Action:**
- Plan to refuel within 2-3 hours
- Complete current task
- Head to refueling location

##### F25 - Fuel Reserve Only
**Description:** Level < 20%  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Operating on reserve fuel
- Refueling overdue

**Troubleshooting Steps:**
1. Refuel immediately
2. Avoid air entering fuel system
3. Monitor for fuel starvation symptoms

**Operator Action:**
- Refuel immediately
- Avoid steep slopes
- Keep engine running smoothly
- Do not allow tank to run dry

##### F26 - Fuel Level Dropping Fast
**Description:** Abnormal consumption rate  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fuel leak
- Excessive engine load
- Fuel theft
- Faulty fuel level sensor

**Troubleshooting Steps:**
1. Inspect for fuel leaks immediately
2. Check fuel consumption rate
3. Verify sensor accuracy
4. Monitor fuel level closely

**Operator Action:**
- Inspect for leaks immediately
- Reduce engine load
- Monitor fuel level closely
- Contact maintenance if leak suspected

#### F30-F39: Fuel Consumption Issues

##### F30 - Fuel Consumption Sensor Error
**Description:** Reading invalid or missing  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty flow sensor
- Damaged sensor wiring
- ECM communication error
- Sensor contaminated

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect electrical connections
3. Clean sensor if accessible
4. Test sensor operation
5. Replace if faulty

**Operator Action:**
- Track fuel consumption manually
- Note hours between refueling
- Calculate consumption rate
- Schedule sensor replacement

##### F31 - Fuel Consumption High
**Description:** Rate > 16 L/h consistently  
**Severity:** Info (Blue)  
**Possible Causes:**
- Heavy work load
- High engine RPM
- Inefficient operation
- Engine needs service

**Troubleshooting Steps:**
1. Review operating conditions
2. Check engine RPM usage
3. Verify proper operation technique
4. Check air filter restriction
5. Review maintenance status

**Operator Action:**
- Review work techniques
- Reduce engine RPM if possible
- Use economy mode if available
- Schedule maintenance if overdue

##### F32 - Fuel Consumption Very High
**Description:** Rate > 18 L/h  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Excessive engine load
- Fuel system problem
- Engine efficiency degraded
- Air filter severely restricted

**Troubleshooting Steps:**
1. Reduce engine load
2. Check air filter
3. Inspect fuel system for leaks
4. Test fuel injectors
5. Check engine compression

**Operator Action:**
- Reduce work intensity
- Check air filter immediately
- Monitor consumption closely
- Schedule service if persists

##### F33 - Fuel Consumption Abnormal
**Description:** Rate inconsistent with load  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fuel leak
- Faulty fuel injector
- Engine problem
- Incorrect sensor reading

**Troubleshooting Steps:**
1. Inspect for fuel leaks
2. Monitor consumption pattern
3. Check engine performance
4. Test fuel injectors
5. Verify sensor accuracy

**Operator Action:**
- Inspect for leaks
- Monitor consumption closely
- Note operating conditions
- Schedule diagnostic service

##### F34 - Fuel Efficiency Degraded
**Description:** Higher consumption than expected  
**Severity:** Info (Blue)  
**Possible Causes:**
- Engine needs service
- Air filter restricted
- Fuel quality poor
- Operating technique

**Troubleshooting Steps:**
1. Check maintenance status
2. Replace air filter
3. Verify fuel quality
4. Review operating practices
5. Schedule service if overdue

**Operator Action:**
- Check air filter
- Review operating techniques
- Use economy mode
- Schedule maintenance

##### F35 - Fuel Leak Suspected
**Description:** High consumption with low work  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fuel leak present
- Fuel line damage
- Injector leaking
- Fuel tank damage

**Troubleshooting Steps:**
1. **STOP** and inspect for leaks
2. Check all fuel lines
3. Inspect fuel tank
4. Check injector area for fuel
5. Smell for fuel odor

**Operator Action:**
- Stop and inspect immediately
- Look for fuel on ground
- Smell for fuel odor
- Do not operate if leak confirmed
- Contact maintenance

##### F36 - Fuel System Fault
**Description:** Consumption rate erratic  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fuel system air leak
- Faulty fuel pump
- Clogged fuel filter
- Injector problem

**Troubleshooting Steps:**
1. Check fuel filters
2. Inspect for air leaks
3. Test fuel pump pressure
4. Check injector operation
5. Bleed fuel system if needed

**Operator Action:**
- Monitor engine performance
- Check for rough running
- Replace fuel filters if due
- Schedule diagnostic service

### 6.4 Fuel System Troubleshooting

#### Quick Diagnostic Guide

**SYMPTOM: Engine Runs Rough**
Possible Codes: F33, F36  
Check:
1. Fuel filters - replace if due
2. Fuel quality - drain if contaminated
3. Air in system - bleed fuel system
4. Fuel pump - test pressure
5. Injectors - may need service

**SYMPTOM: High Fuel Consumption**
Possible Codes: F31, F32, F34, F35  
Check:
1. Air filter - replace if restricted
2. Operating technique - review practices
3. Fuel leaks - inspect entire system
4. Engine load - reduce if excessive
5. Maintenance - perform if overdue

**SYMPTOM: Low Fuel Warning**
Possible Codes: F21, F22, F23, F25  
Check:
1. Fuel level - refuel immediately
2. Consumption rate - verify normal
3. Fuel leaks - inspect system
4. Operating hours - calculate consumption

#### Fuel System Maintenance

**DAILY CHECKS:**
- Check fuel level
- Inspect for fuel leaks
- Drain water from fuel separator
- Check for fuel odor

**WEEKLY CHECKS:**
- Detailed leak inspection
- Check fuel quality
- Inspect fuel lines and connections
- Monitor consumption rate

**250-HOUR SERVICE:**
- Drain water separator
- Inspect fuel lines
- Check fuel pump operation
- Clean fuel tank breather

**500-HOUR SERVICE:**
- Replace primary fuel filter
- Replace secondary fuel filter
- Replace water separator element
- Inspect fuel tank interior
- Clean fuel system

**FUEL SPECIFICATIONS:**
- Type: Ultra-low sulfur diesel (ULSD)
- Cetane Rating: Minimum 45
- Tank Capacity: 380 liters (100 gallons)
- Filter Change: 500 hours

**REFUELING SAFETY:**
1. Stop engine and allow to cool
2. No smoking or open flames
3. Ground fuel nozzle to tank
4. Do not overfill tank
5. Clean up any spills immediately
6. Check for leaks after refueling

---

*End of Section 6*

**Next:** Section 7 - Hydraulic System

## Section 7: Hydraulic System

### 7.1 Hydraulic System Overview

The hydraulic system provides power for all work functions including boom, arm, bucket, and swing operations. The system uses variable displacement pumps with load-sensing technology for optimal efficiency and control.

#### Hydraulic System Components

**PRIMARY COMPONENTS:**
1. **Main Pumps**: Dual tandem piston pumps, 2 × 140 cc/rev
2. **Hydraulic Tank**: 280-liter capacity with breather and filter
3. **Control Valves**: Proportional spool valves with pilot control
4. **Hydraulic Cylinders**: Boom, arm, bucket cylinders
5. **Swing Motor**: Axial piston motor with brake
6. **Travel Motors**: Dual motors for track drive
7. **Oil Cooler**: Air-to-oil heat exchanger
8. **Filters**: Suction, return, and pilot filters
9. **Pressure Sensors**: System and pump pressure monitoring

**MONITORED PARAMETERS:**
- System pressure (PSI)
- Pump pressure (PSI)
- Pump RPM
- Fluid temperature (°C)
- Fluid level (%)

### 7.2 Hydraulic Components and Operation

#### Hydraulic Pressure Gauges

**SYSTEM PRESSURE:**
- **Normal Range**: 2700-3000 PSI
- **Low Warning**: 2500-2700 PSI
- **Critical Low**: <2500 PSI
- **High Warning**: 3000-3100 PSI
- **Critical High**: >3300 PSI

**PUMP PRESSURE:**
- **Normal Range**: 2600-3000 PSI
- **Low Warning**: 2200-2600 PSI
- **Critical Low**: <2200 PSI
- **High Warning**: 3000-3200 PSI
- **Critical High**: >3200 PSI

#### Hydraulic Fluid Temperature

**NORMAL OPERATING RANGE:**
- **Optimal**: 50-80°C (122-176°F)
- **Acceptable**: 45-85°C (113-185°F)
- **Warning**: 80-85°C (176-185°F)
- **Critical**: >85°C (>185°F)

### 7.3 Hydraulic System Diagnostic Codes (H##)

#### H20-H39, H50-H52: Hydraulic System Pressure Issues

##### H20 - Hydraulic Pressure Sensor Error
**Description:** Pressure reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty pressure sensor
- Damaged sensor wiring
- Electrical connection corrosion
- Sensor contaminated with debris

**Troubleshooting Steps:**
1. Check sensor wiring for damage
2. Inspect electrical connector
3. Clean sensor port
4. Test sensor with known pressure
5. Replace sensor if faulty

**Operator Action:**
- Monitor hydraulic function performance
- Check for unusual sounds
- Reduce work load as precaution
- Schedule sensor replacement

##### H21 - Hydraulic Pressure Low Warning
**Description:** Pressure 2500-2700 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Low hydraulic fluid level
- Worn hydraulic pump
- Internal leakage
- Relief valve setting low
- Pump cavitation

**Troubleshooting Steps:**
1. Check hydraulic fluid level
2. Inspect for external leaks
3. Test pump output pressure
4. Check relief valve setting
5. Inspect pump for wear

**Operator Action:**
- Check fluid level immediately
- Reduce work load
- Monitor pressure closely
- Avoid heavy lifting
- Schedule service if persists

##### H22 - Hydraulic Pressure Critical Low
**Description:** Pressure < 2500 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Very low fluid level
- Pump failure
- Major internal leak
- Relief valve stuck open
- Broken pump drive

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check hydraulic fluid level
3. Inspect for major leaks
4. Check pump operation
5. Test relief valve

**Operator Action:**
- **STOP IMMEDIATELY**
- Check fluid level
- Inspect for leaks
- Do not operate hydraulics
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### H23 - Hydraulic Pressure Very Low
**Description:** Pressure < 2300 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump complete failure
- Catastrophic internal leak
- Pump drive shaft broken
- Major component failure

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Inspect for catastrophic failure
3. Check pump drive connection
4. Look for hydraulic fluid on ground
5. Requires immediate professional service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not attempt to operate hydraulics
- Inspect for major leaks
- Tag machine "OUT OF SERVICE - NO HYDRAULIC PRESSURE"
- Contact maintenance immediately

##### H24 - Hydraulic Pressure Unstable
**Description:** Pressure fluctuates >200 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Aerated hydraulic fluid
- Pump cavitation
- Faulty pressure sensor
- Intermittent blockage
- Worn pump components

**Troubleshooting Steps:**
1. Check hydraulic fluid level
2. Look for fluid foaming
3. Test pressure sensor
4. Inspect pump suction line
5. Check for air leaks

**Operator Action:**
- Check fluid level
- Reduce work load
- Monitor pressure pattern
- Avoid jerky movements
- Schedule service

##### H25 - Hydraulic Pressure Drop
**Description:** Sudden drop >300 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Sudden hydraulic leak
- Relief valve opened unexpectedly
- Pump failure beginning
- Hydraulic line rupture

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check fluid level
3. Inspect for new leaks
4. Check relief valve
5. Verify pump operation

**Operator Action:**
- **STOP IMMEDIATELY**
- Check fluid level
- Inspect for leaks
- Do not operate until cause found
- Contact maintenance

##### H50 - Hydraulic Pressure High Warning
**Description:** Pressure > 3100 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Relief valve setting high
- Cold hydraulic fluid
- System restriction
- Control valve problem

**Troubleshooting Steps:**
1. Allow fluid to warm up
2. Check relief valve setting
3. Inspect for restrictions
4. Test control valves
5. Monitor pressure as fluid warms

**Operator Action:**
- Allow extended warm-up
- Reduce work load
- Monitor pressure trend
- If persists when warm, stop
- Schedule service

##### H51 - Hydraulic Pressure Critical High
**Description:** Pressure > 3300 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Relief valve stuck closed
- Severe system restriction
- Control valve stuck
- Pressure sensor error

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Allow system to depressurize
3. Test relief valve operation
4. Check for restrictions
5. Verify sensor reading

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate hydraulics
- Allow pressure to bleed off
- Check for component damage
- Contact maintenance immediately

##### H52 - Hydraulic Relief Valve Active
**Description:** Pressure at max limit  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Cylinder at end of stroke
- Overloading machine
- Control valve held too long
- Excessive force applied

**Troubleshooting Steps:**
1. Release control immediately
2. Verify not overloading
3. Check cylinder positions
4. Test relief valve setting
5. Review operating technique

**Operator Action:**
- Release controls immediately
- Avoid forcing movements
- Check load capacity
- Use proper operating technique
- Reduce applied force

#### H30-H39, H53-H54: Hydraulic Pump Issues

##### H30 - Hydraulic Pump Pressure Sensor Error
**Description:** Reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty pump pressure sensor
- Damaged sensor wiring
- Electrical connection problem
- Sensor port contaminated

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect electrical connector
3. Clean sensor port
4. Test sensor accuracy
5. Replace if faulty

**Operator Action:**
- Monitor pump performance
- Listen for unusual sounds
- Reduce work load
- Schedule sensor replacement

##### H31 - Hydraulic Pump Pressure Low Warning
**Description:** Pressure 2200-2600 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Worn pump components
- Low fluid level
- Pump cavitation
- Internal leakage
- Suction line restriction

**Troubleshooting Steps:**
1. Check hydraulic fluid level
2. Inspect suction line
3. Test pump output
4. Check for cavitation noise
5. Inspect pump for wear

**Operator Action:**
- Check fluid level
- Reduce work load
- Monitor pump sounds
- Avoid heavy operations
- Schedule pump inspection

##### H32 - Hydraulic Pump Pressure Critical Low
**Description:** Pressure < 2200 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump severe wear
- Pump failure
- Major internal leakage
- Broken pump components

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check fluid level
3. Listen for pump noise
4. Inspect for leaks
5. Test pump operation

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate hydraulics
- Check fluid level
- Listen for unusual pump sounds
- Contact maintenance immediately

##### H33 - Hydraulic Pump Pressure Very Low
**Description:** Pressure < 2000 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump catastrophic failure
- Pump drive failure
- Complete internal failure
- Pump seized

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Inspect pump for damage
3. Check pump drive
4. Look for metal debris in fluid
5. Requires pump replacement

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not attempt operation
- Tag machine "OUT OF SERVICE - PUMP FAILURE"
- Contact maintenance immediately

##### H34 - Hydraulic Pump Not Building Pressure
**Description:** Pressure stays low at high RPM  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump complete failure
- Pump drive sheared
- Pump internal damage
- Suction line collapsed

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check pump drive connection
3. Inspect suction line
4. Test pump manually if possible
5. Requires immediate service

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not continue operation
- Check for obvious damage
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### H35 - Hydraulic Pump Cavitation Suspected
**Description:** Erratic pressure + noise  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Low fluid level
- Restricted suction line
- Suction filter clogged
- Air leak in suction line
- Fluid too cold

**Troubleshooting Steps:**
1. Check fluid level immediately
2. Inspect suction line
3. Check suction filter
4. Look for air leaks
5. Allow fluid to warm

**Operator Action:**
- Check fluid level immediately
- Listen for whining/grinding noise
- Allow warm-up if cold
- Reduce work load
- Schedule immediate service

##### H53 - Hydraulic Pump Pressure High
**Description:** Pressure > 3000 PSI  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Pump compensator problem
- System restriction
- Cold hydraulic fluid
- Control valve issue

**Troubleshooting Steps:**
1. Allow fluid to warm
2. Check pump compensator
3. Inspect for restrictions
4. Test control valves
5. Monitor pressure trend

**Operator Action:**
- Allow extended warm-up
- Reduce work load
- Monitor pressure
- Schedule service if persists

##### H54 - Hydraulic Pump Overpressure
**Description:** Pressure > 3200 PSI  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump compensator stuck
- Severe restriction
- Control valve stuck
- Pump malfunction

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Allow pressure to bleed off
3. Test pump compensator
4. Check for restrictions
5. Inspect control valves

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate hydraulics
- Allow system to depressurize
- Contact maintenance immediately

---

*Continued in next part...*

#### H01-H09, H55-H56: Hydraulic Pump RPM Issues

##### H01 - Hydraulic Pump RPM Sensor Error
**Description:** RPM reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty RPM sensor
- Damaged sensor wiring
- Sensor misalignment
- ECM communication error

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect sensor mounting
3. Verify sensor alignment
4. Test sensor output
5. Replace if faulty

**Operator Action:**
- Monitor pump performance
- Listen for unusual sounds
- Schedule sensor replacement

##### H02 - Hydraulic Pump RPM Low
**Description:** RPM < 1000 during operation  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Low engine RPM
- Pump drive slipping
- Pump drive belt loose
- Engine problem

**Troubleshooting Steps:**
1. Check engine RPM
2. Inspect pump drive belt
3. Check belt tension
4. Verify pump drive connection
5. Test engine performance

**Operator Action:**
- Increase engine RPM
- Check pump drive belt
- Monitor pump performance
- Schedule service if persists

##### H03 - Hydraulic Pump RPM Mismatch
**Description:** RPM not matching engine RPM  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Pump drive slipping
- Belt slipping
- Sensor error
- Drive coupling worn

**Troubleshooting Steps:**
1. Check pump drive belt
2. Inspect drive coupling
3. Verify sensor accuracy
4. Test belt tension
5. Check for belt wear

**Operator Action:**
- Reduce work load
- Check drive belt
- Monitor pump performance
- Schedule immediate service

##### H04 - Hydraulic Pump RPM Erratic
**Description:** RPM fluctuating abnormally  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Belt slipping intermittently
- Faulty RPM sensor
- Drive coupling problem
- Engine RPM unstable

**Troubleshooting Steps:**
1. Check belt condition and tension
2. Test RPM sensor
3. Inspect drive coupling
4. Check engine RPM stability
5. Look for belt debris

**Operator Action:**
- Reduce work load
- Monitor pump sounds
- Check drive belt
- Schedule service

##### H05 - Hydraulic Pump Stalled
**Description:** RPM = 0 with engine running  
**Severity:** Critical (Red)  
**Possible Causes:**
- Pump drive belt broken
- Pump seized
- Drive coupling failed
- Pump shaft broken

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect pump drive belt
3. Check for pump seizure
4. Inspect drive coupling
5. Requires immediate service

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate hydraulics
- Inspect drive belt
- Tag machine "OUT OF SERVICE - PUMP STALLED"
- Contact maintenance immediately

##### H55 - Hydraulic Pump RPM High
**Description:** RPM > 1950  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Excessive engine RPM
- Incorrect drive ratio
- Sensor error

**Troubleshooting Steps:**
1. Check engine RPM
2. Reduce engine speed
3. Verify sensor accuracy
4. Check drive ratio

**Operator Action:**
- Reduce engine RPM
- Monitor pump temperature
- Avoid high RPM operation
- Schedule service

##### H56 - Hydraulic Pump Overspeeding
**Description:** RPM > 2100  
**Severity:** Critical (Red)  
**Possible Causes:**
- Engine overspeeding
- Drive ratio incorrect
- Pump damage imminent

**Troubleshooting Steps:**
1. **REDUCE ENGINE RPM IMMEDIATELY**
2. Check engine governor
3. Verify drive ratio
4. Inspect for pump damage

**Operator Action:**
- **REDUCE ENGINE RPM IMMEDIATELY**
- Stop hydraulic operations
- Check engine RPM
- Contact maintenance

#### H40-H49: Hydraulic Fluid Temperature Issues

##### H40 - Hydraulic Fluid Temp Sensor Error
**Description:** Temperature reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty temperature sensor
- Damaged sensor wiring
- Electrical connection problem
- Sensor contaminated

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect electrical connector
3. Test sensor resistance
4. Clean sensor area
5. Replace if faulty

**Operator Action:**
- Monitor for overheating signs
- Check fluid level
- Reduce work load
- Schedule sensor replacement

##### H41 - Hydraulic Fluid Temp Below Normal
**Description:** Temp < 50°C during operation  
**Severity:** Info (Blue)  
**Possible Causes:**
- Cold ambient temperature
- Short operating period
- Oil cooler stuck open

**Troubleshooting Steps:**
1. Allow longer warm-up
2. Check oil cooler operation
3. Monitor temperature trend
4. Verify sensor accuracy

**Operator Action:**
- Allow extended warm-up
- Avoid heavy loads until warmed
- Monitor temperature

##### H42 - Hydraulic Fluid Temp High Warning
**Description:** Temp 80-85°C  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Heavy work load
- High ambient temperature
- Oil cooler restriction
- Low fluid level
- Oil cooler fan not working

**Troubleshooting Steps:**
1. Reduce work load
2. Check fluid level
3. Inspect oil cooler for blockage
4. Verify cooler fan operation
5. Check for fluid contamination

**Operator Action:**
- Reduce work load immediately
- Allow system to idle and cool
- Check fluid level
- Monitor temperature

##### H43 - Hydraulic Fluid Temp Critical High
**Description:** Temp > 85°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Oil cooler failure
- Very low fluid level
- Severe system restriction
- Pump failure

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Allow system to cool (30+ minutes)
3. Check fluid level when cool
4. Inspect oil cooler
5. **DO NOT RESTART** until corrected

**Operator Action:**
- **STOP IMMEDIATELY**
- Shut down engine
- Allow complete cooling
- Check fluid level when cool
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### H44 - Hydraulic Fluid Temp Very High
**Description:** Temp > 90°C  
**Severity:** Critical (Red)  
**Possible Causes:**
- Complete oil cooler failure
- Catastrophic system problem
- Major fluid loss
- Pump seizure imminent

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Allow extended cooling
3. Inspect for catastrophic failure
4. Check for fluid leaks
5. Requires immediate service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not restart
- Allow extended cooling (1+ hour)
- Inspect for damage
- Tag machine "OUT OF SERVICE - OVERHEATED"
- Contact maintenance immediately

##### H45 - Hydraulic Fluid Temp Rising Fast
**Description:** Temp increase >8°C in 2 minutes  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Sudden heavy load
- Oil cooler failure
- Low fluid level
- System restriction

**Troubleshooting Steps:**
1. **IMMEDIATELY** reduce work load
2. Monitor temperature trend
3. Check fluid level
4. Inspect oil cooler
5. Verify cooler fan operation

**Operator Action:**
- Reduce load immediately
- Allow system to idle
- Monitor temperature
- If continues rising, shut down

##### H46 - Hydraulic Cooling System Fault
**Description:** High temp despite low load  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Oil cooler blocked
- Cooler fan not operating
- Thermostat stuck closed
- Low coolant affecting oil cooler

**Troubleshooting Steps:**
1. Reduce load and idle
2. Check oil cooler for blockage
3. Verify cooler fan operation
4. Test oil cooler thermostat
5. Check engine coolant level

**Operator Action:**
- Stop work immediately
- Allow system to idle
- Monitor temperature
- If doesn't improve, shut down
- Schedule immediate service

#### H60-H69: Hydraulic Fluid Level Issues

##### H60 - Hydraulic Fluid Level Sensor Error
**Description:** Level reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty level sensor
- Damaged sensor wiring
- Sensor contaminated
- Float stuck

**Troubleshooting Steps:**
1. Check fluid level visually
2. Inspect sensor wiring
3. Clean sensor area
4. Test sensor operation
5. Replace if faulty

**Operator Action:**
- Check level visually in tank
- Monitor system performance
- Check level daily manually
- Schedule sensor replacement

##### H61 - Hydraulic Fluid Level Low Warning
**Description:** Level 70-75%  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Normal fluid loss
- Small hydraulic leak
- Fluid not added at service
- Cylinder rods extended

**Troubleshooting Steps:**
1. Verify level in tank
2. Inspect for hydraulic leaks
3. Add fluid to proper level
4. Retract cylinders and recheck
5. Monitor consumption rate

**Operator Action:**
- Check level in hydraulic tank
- Add fluid to MAX mark
- Inspect for leaks
- Monitor level daily

##### H62 - Hydraulic Fluid Level Critical Low
**Description:** Level < 70%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Significant hydraulic leak
- Major seal failure
- Cylinder leak
- Hose rupture

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check level in tank
3. Inspect thoroughly for leaks
4. Check all cylinders
5. Inspect all hoses

**Operator Action:**
- **STOP IMMEDIATELY**
- Check hydraulic fluid level
- Inspect for leaks
- Add fluid if safe
- Do not operate until level corrected
- Contact maintenance if leak found

##### H63 - Hydraulic Fluid Level Very Low
**Description:** Level < 60%  
**Severity:** Critical (Red)  
**Possible Causes:**
- Major hydraulic leak
- Catastrophic seal failure
- Hose burst
- Tank damage

**Troubleshooting Steps:**
1. **EMERGENCY SHUTDOWN**
2. Inspect for major leaks
3. Check for fluid on ground
4. Look for damaged hoses
5. Requires immediate service

**Operator Action:**
- **EMERGENCY SHUTDOWN**
- Do not restart
- Inspect for major leaks
- Check ground for fluid
- Tag machine "OUT OF SERVICE - LOW HYDRAULIC FLUID"
- Contact maintenance immediately

##### H64 - Hydraulic Fluid Level Dropping Fast
**Description:** Level drops >5% in 30 minutes  
**Severity:** Critical (Red)  
**Possible Causes:**
- Active hydraulic leak
- Seal failure in progress
- Hose failure
- Cylinder seal failure

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect entire hydraulic system
3. Check all cylinders
4. Inspect all hoses
5. Locate and repair leak

**Operator Action:**
- **STOP IMMEDIATELY**
- Inspect for active leaks
- Do not continue operation
- Tag machine "OUT OF SERVICE"
- Contact maintenance immediately

##### H65 - Hydraulic Leak Suspected
**Description:** Rapid level decrease detected  
**Severity:** Critical (Red)  
**Possible Causes:**
- Hydraulic leak in progress
- Failed seal or hose
- Damaged cylinder
- Cracked component

**Troubleshooting Steps:**
1. Stop and inspect immediately
2. Check all visible hydraulic lines
3. Inspect cylinders
4. Check pump and motor areas
5. Look for fluid on ground

**Operator Action:**
- Stop immediately
- Perform thorough inspection
- Do not operate until leak found and repaired
- Contact maintenance

##### H66 - Add Hydraulic Fluid Required
**Description:** Level < 75% for extended period  
**Severity:** Alert (Orange)  
**Possible Causes:**
- Fluid not added when needed
- Gradual fluid loss
- Small persistent leak

**Troubleshooting Steps:**
1. Check fluid level in tank
2. Add fluid to MAX mark
3. Inspect for small leaks
4. Monitor consumption rate
5. Adjust checking frequency

**Operator Action:**
- Add fluid to proper level
- Inspect for leaks
- Check level more frequently
- Note consumption rate

##### H67 - Hydraulic System Contamination
**Description:** Level reading abnormal  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Fluid contaminated with water
- Fluid contaminated with dirt
- Fluid foaming
- Sensor malfunction

**Troubleshooting Steps:**
1. Check fluid condition
2. Look for water in fluid
3. Check for foaming
4. Test fluid sample
5. Change fluid if contaminated

**Operator Action:**
- Check fluid appearance
- Look for milky color (water)
- Check for foaming
- Schedule fluid analysis
- Change fluid if contaminated

### 7.4 Hydraulic System Troubleshooting

#### Quick Diagnostic Guide

**SYMPTOM: Slow Hydraulic Operation**
Possible Codes: H21, H22, H31, H32  
Check:
1. Hydraulic fluid level - add if low
2. Hydraulic filter - replace if restricted
3. Pump pressure - test output
4. Control valves - check operation
5. Cylinder seals - inspect for leaks

**SYMPTOM: High Hydraulic Temperature**
Possible Codes: H42, H43, H44, H45, H46  
Check:
1. Fluid level - must be adequate
2. Oil cooler - clean external fins
3. Work load - reduce if excessive
4. Cooler fan - verify operation
5. Fluid condition - check for contamination

**SYMPTOM: Hydraulic Fluid Loss**
Possible Codes: H61, H62, H63, H64, H65  
Check:
1. External leaks - inspect all hoses and cylinders
2. Cylinder seals - check for leakage
3. Pump seals - inspect for leaks
4. Hose connections - tighten if loose
5. Tank - check for cracks

**SYMPTOM: Noisy Hydraulic Pump**
Possible Codes: H35, H61, H62  
Check:
1. Fluid level - must be above minimum
2. Suction filter - replace if clogged
3. Suction line - check for restrictions
4. Air leaks - inspect suction side
5. Pump wear - may need replacement

#### Hydraulic System Maintenance

**DAILY CHECKS:**
- Check hydraulic fluid level
- Inspect for hydraulic leaks
- Monitor hydraulic temperature
- Check for unusual sounds
- Inspect hoses for damage

**WEEKLY CHECKS:**
- Detailed leak inspection
- Check all cylinder rods for damage
- Inspect hose routing and support
- Check fluid condition
- Monitor system pressure

**250-HOUR SERVICE:**
- Check hydraulic filter restriction
- Inspect all hoses and connections
- Check cylinder rod seals
- Lubricate cylinder pins
- Inspect pump drive belt

**1000-HOUR SERVICE:**
- Replace hydraulic filter
- Change hydraulic fluid
- Inspect pump condition
- Check relief valve setting
- Inspect all cylinders
- Clean hydraulic tank breather

**HYDRAULIC FLUID SPECIFICATIONS:**
- Type: ISO VG 46 hydraulic oil
- Capacity: 280 liters (74 gallons)
- Filter Rating: 10 micron absolute
- Change Interval: 1000 hours

---

*End of Section 7*

**Next:** Section 8 - Track System

## Section 8: Track System

### 8.1 Track System Overview

The track system provides machine mobility and stability. The OkTank-3000 uses a heavy-duty undercarriage with hydraulically-driven track motors and adjustable track tension for optimal performance across various terrain conditions.

#### Track System Components

**PRIMARY COMPONENTS:**
1. **Track Motors**: Dual axial piston motors, variable displacement
2. **Final Drives**: Planetary gear reduction, sealed units
3. **Track Chains**: Steel link construction with rubber pads
4. **Track Rollers**: 7 per side, sealed bearings
5. **Idlers**: Front-mounted, adjustable for tension
6. **Sprockets**: Rear-mounted drive wheels
7. **Track Frames**: Heavy-duty welded construction
8. **Tension Cylinders**: Hydraulic adjustment system

**MONITORED PARAMETERS:**
- Left track speed (km/h)
- Right track speed (km/h)
- Left track tension (kN)
- Right track tension (kN)

### 8.2 Track Operation and Adjustment

#### Track Speed Monitoring

**NORMAL OPERATING RANGE:**
- **Low Speed**: 0-3.5 km/h
- **High Speed**: 3.5-5.0 km/h
- **Maximum**: 5.2 km/h
- **Warning**: >5.5 km/h

#### Track Tension Specifications

**PROPER TENSION RANGE:**
- **Optimal**: 60-70 kN
- **Acceptable**: 55-75 kN
- **Low Warning**: 50-55 kN
- **Critical Low**: <50 kN
- **High Warning**: 75-80 kN
- **Critical High**: >80 kN

**CHECKING TRACK TENSION:**
1. Park on level, firm ground
2. Measure sag at midpoint between rollers
3. Proper sag: 30-50mm
4. Adjust if outside specification

### 8.3 Track System Diagnostic Codes (T##)

#### T01-T05, T55: Left Track Speed Issues

##### T01 - Left Track Speed Sensor Error
**Description:** Speed reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty speed sensor
- Damaged sensor wiring
- Sensor misalignment
- Debris on sensor target

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect sensor mounting
3. Clean sensor and target
4. Test sensor output
5. Replace if faulty

**Operator Action:**
- Monitor track operation
- Check for unusual sounds
- Reduce travel speed
- Schedule sensor replacement

##### T02 - Left Track Speed Zero with Command
**Description:** Track not moving when commanded  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor failure
- Final drive problem
- Hydraulic pressure low
- Control valve stuck
- Parking brake engaged

**Troubleshooting Steps:**
1. Check parking brake
2. Verify hydraulic pressure
3. Test control valve
4. Inspect track motor
5. Check final drive

**Operator Action:**
- Check parking brake
- Verify hydraulic system operating
- Try opposite direction
- Do not force operation
- Contact maintenance

##### T03 - Left Track Speed Low
**Description:** Speed abnormally low for command  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor wear
- Final drive problem
- Low hydraulic pressure
- Track too tight
- Track binding

**Troubleshooting Steps:**
1. Check hydraulic pressure
2. Verify track tension
3. Inspect for binding
4. Test track motor
5. Check final drive oil level

**Operator Action:**
- Check track tension
- Reduce work load
- Monitor track operation
- Schedule service

##### T04 - Left Track Speed Erratic
**Description:** Speed fluctuating abnormally  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor problem
- Hydraulic pressure unstable
- Control valve issue
- Track slipping
- Sensor malfunction

**Troubleshooting Steps:**
1. Check hydraulic pressure
2. Test control valve
3. Inspect track condition
4. Verify sensor operation
5. Check track motor

**Operator Action:**
- Reduce travel speed
- Monitor track operation
- Avoid steep slopes
- Schedule service

##### T05 - Left Track Slipping
**Description:** Speed inconsistent with engine power  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track too loose
- Worn sprocket
- Damaged track pads
- Muddy conditions
- Track motor problem

**Troubleshooting Steps:**
1. Check track tension
2. Inspect sprocket wear
3. Check track pad condition
4. Verify ground conditions
5. Test track motor

**Operator Action:**
- Check track tension
- Inspect sprocket and pads
- Adjust tension if needed
- Avoid slippery terrain
- Schedule service if persists

##### T55 - Left Track Overspeed
**Description:** Speed > 5.5 km/h  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Excessive travel speed
- Downhill operation
- Control system problem
- Sensor error

**Troubleshooting Steps:**
1. Reduce travel speed
2. Check terrain conditions
3. Test speed control
4. Verify sensor accuracy

**Operator Action:**
- Reduce travel speed immediately
- Use caution on slopes
- Monitor speed closely
- Schedule service

#### T20-T24, T50-T53: Left Track Tension Issues

##### T20 - Left Track Tension Sensor Error
**Description:** Tension reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty tension sensor
- Damaged sensor wiring
- Sensor misalignment
- Hydraulic pressure sensor issue

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect sensor mounting
3. Test sensor output
4. Verify hydraulic pressure
5. Replace if faulty

**Operator Action:**
- Check track tension manually
- Monitor track operation
- Schedule sensor replacement

##### T21 - Left Track Tension Low Warning
**Description:** Tension 50-55 kN  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track needs adjustment
- Tension cylinder leak
- Track stretched
- Idler adjustment needed

**Troubleshooting Steps:**
1. Measure track sag
2. Adjust track tension
3. Check tension cylinder
4. Inspect for leaks
5. Verify idler position

**Operator Action:**
- Check track sag (should be 30-50mm)
- Adjust tension if needed
- Monitor for further loosening
- Schedule adjustment

##### T22 - Left Track Tension Critical Low
**Description:** Tension < 50 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track very loose
- Tension cylinder failure
- Track severely stretched
- Idler adjustment lost

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Measure track sag
3. Inspect tension cylinder
4. Check for hydraulic leaks
5. Adjust tension

**Operator Action:**
- **STOP IMMEDIATELY**
- Check track sag
- Do not operate with loose track
- Adjust tension before continuing
- Contact maintenance if can't adjust

##### T23 - Left Track Too Loose
**Description:** Tension < 45 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track extremely loose
- Tension system failure
- Track damage
- Safety hazard

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect track condition
3. Check tension system
4. Look for damage
5. Requires immediate adjustment

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate
- Inspect track for damage
- Tag machine "OUT OF SERVICE - LOOSE TRACK"
- Contact maintenance immediately

##### T24 - Left Track Tension Dropping
**Description:** Tension decreasing rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Tension cylinder leak
- Hydraulic leak
- Track stretching
- Idler moving

**Troubleshooting Steps:**
1. Stop and inspect
2. Check tension cylinder for leaks
3. Inspect hydraulic lines
4. Verify idler position
5. Adjust tension

**Operator Action:**
- Stop and inspect
- Check for hydraulic leaks
- Adjust tension
- Monitor closely
- Schedule service

##### T50 - Left Track Tension High Warning
**Description:** Tension 75-80 kN  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track too tight
- Over-adjustment
- Track binding
- Debris in track

**Troubleshooting Steps:**
1. Measure track sag
2. Adjust tension if needed
3. Check for binding
4. Inspect for debris
5. Verify proper adjustment

**Operator Action:**
- Check track sag
- Reduce tension if too tight
- Inspect for binding
- Remove debris if present

##### T51 - Left Track Tension Critical High
**Description:** Tension > 80 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track severely over-tightened
- Track binding
- Debris jamming track
- Component damage risk

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Measure track sag
3. Reduce tension
4. Inspect for binding
5. Check for debris

**Operator Action:**
- **STOP IMMEDIATELY**
- Reduce track tension
- Inspect for binding or debris
- Do not operate until corrected
- Contact maintenance if binding

##### T52 - Left Track Too Tight
**Description:** Tension > 85 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track extremely over-tightened
- Severe binding
- Component damage occurring
- Safety hazard

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Reduce tension immediately
3. Inspect for damage
4. Check all components
5. Requires immediate correction

**Operator Action:**
- **STOP IMMEDIATELY**
- Reduce tension immediately
- Inspect for component damage
- Tag machine "OUT OF SERVICE - OVER-TIGHT TRACK"
- Contact maintenance

##### T53 - Left Track Tension Fluctuating
**Description:** Tension varies >10 kN rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Tension cylinder problem
- Hydraulic pressure unstable
- Track binding intermittently
- Sensor malfunction

**Troubleshooting Steps:**
1. Check tension cylinder
2. Verify hydraulic pressure
3. Inspect for binding
4. Test sensor
5. Check track condition

**Operator Action:**
- Reduce travel speed
- Monitor tension
- Inspect track operation
- Schedule service

#### T10-T14, T56: Right Track Speed Issues

##### T10 - Right Track Speed Sensor Error
**Description:** Speed reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty speed sensor
- Damaged sensor wiring
- Sensor misalignment
- Debris on sensor target

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect sensor mounting
3. Clean sensor and target
4. Test sensor output
5. Replace if faulty

**Operator Action:**
- Monitor track operation
- Check for unusual sounds
- Reduce travel speed
- Schedule sensor replacement

##### T11 - Right Track Speed Zero with Command
**Description:** Track not moving when commanded  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor failure
- Final drive problem
- Hydraulic pressure low
- Control valve stuck
- Parking brake engaged

**Troubleshooting Steps:**
1. Check parking brake
2. Verify hydraulic pressure
3. Test control valve
4. Inspect track motor
5. Check final drive

**Operator Action:**
- Check parking brake
- Verify hydraulic system operating
- Try opposite direction
- Do not force operation
- Contact maintenance

##### T12 - Right Track Speed Low
**Description:** Speed abnormally low for command  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor wear
- Final drive problem
- Low hydraulic pressure
- Track too tight
- Track binding

**Troubleshooting Steps:**
1. Check hydraulic pressure
2. Verify track tension
3. Inspect for binding
4. Test track motor
5. Check final drive oil level

**Operator Action:**
- Check track tension
- Reduce work load
- Monitor track operation
- Schedule service

##### T13 - Right Track Speed Erratic
**Description:** Speed fluctuating abnormally  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track motor problem
- Hydraulic pressure unstable
- Control valve issue
- Track slipping
- Sensor malfunction

**Troubleshooting Steps:**
1. Check hydraulic pressure
2. Test control valve
3. Inspect track condition
4. Verify sensor operation
5. Check track motor

**Operator Action:**
- Reduce travel speed
- Monitor track operation
- Avoid steep slopes
- Schedule service

##### T14 - Right Track Slipping
**Description:** Speed inconsistent with engine power  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track too loose
- Worn sprocket
- Damaged track pads
- Muddy conditions
- Track motor problem

**Troubleshooting Steps:**
1. Check track tension
2. Inspect sprocket wear
3. Check track pad condition
4. Verify ground conditions
5. Test track motor

**Operator Action:**
- Check track tension
- Inspect sprocket and pads
- Adjust tension if needed
- Avoid slippery terrain
- Schedule service if persists

##### T56 - Right Track Overspeed
**Description:** Speed > 5.5 km/h  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Excessive travel speed
- Downhill operation
- Control system problem
- Sensor error

**Troubleshooting Steps:**
1. Reduce travel speed
2. Check terrain conditions
3. Test speed control
4. Verify sensor accuracy

**Operator Action:**
- Reduce travel speed immediately
- Use caution on slopes
- Monitor speed closely
- Schedule service

#### T30-T34, T57-T60: Right Track Tension Issues

##### T30 - Right Track Tension Sensor Error
**Description:** Tension reading invalid  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Faulty tension sensor
- Damaged sensor wiring
- Sensor misalignment
- Hydraulic pressure sensor issue

**Troubleshooting Steps:**
1. Check sensor wiring
2. Inspect sensor mounting
3. Test sensor output
4. Verify hydraulic pressure
5. Replace if faulty

**Operator Action:**
- Check track tension manually
- Monitor track operation
- Schedule sensor replacement

##### T31 - Right Track Tension Low Warning
**Description:** Tension 50-55 kN  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track needs adjustment
- Tension cylinder leak
- Track stretched
- Idler adjustment needed

**Troubleshooting Steps:**
1. Measure track sag
2. Adjust track tension
3. Check tension cylinder
4. Inspect for leaks
5. Verify idler position

**Operator Action:**
- Check track sag (should be 30-50mm)
- Adjust tension if needed
- Monitor for further loosening
- Schedule adjustment

##### T32 - Right Track Tension Critical Low
**Description:** Tension < 50 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track very loose
- Tension cylinder failure
- Track severely stretched
- Idler adjustment lost

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Measure track sag
3. Inspect tension cylinder
4. Check for hydraulic leaks
5. Adjust tension

**Operator Action:**
- **STOP IMMEDIATELY**
- Check track sag
- Do not operate with loose track
- Adjust tension before continuing
- Contact maintenance if can't adjust

##### T33 - Right Track Too Loose
**Description:** Tension < 45 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track extremely loose
- Tension system failure
- Track damage
- Safety hazard

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Inspect track condition
3. Check tension system
4. Look for damage
5. Requires immediate adjustment

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not operate
- Inspect track for damage
- Tag machine "OUT OF SERVICE - LOOSE TRACK"
- Contact maintenance immediately

##### T34 - Right Track Tension Dropping
**Description:** Tension decreasing rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Tension cylinder leak
- Hydraulic leak
- Track stretching
- Idler moving

**Troubleshooting Steps:**
1. Stop and inspect
2. Check tension cylinder for leaks
3. Inspect hydraulic lines
4. Verify idler position
5. Adjust tension

**Operator Action:**
- Stop and inspect
- Check for hydraulic leaks
- Adjust tension
- Monitor closely
- Schedule service

##### T57 - Right Track Tension High Warning
**Description:** Tension 75-80 kN  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track too tight
- Over-adjustment
- Track binding
- Debris in track

**Troubleshooting Steps:**
1. Measure track sag
2. Adjust tension if needed
3. Check for binding
4. Inspect for debris
5. Verify proper adjustment

**Operator Action:**
- Check track sag
- Reduce tension if too tight
- Inspect for binding
- Remove debris if present

##### T58 - Right Track Tension Critical High
**Description:** Tension > 80 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track severely over-tightened
- Track binding
- Debris jamming track
- Component damage risk

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Measure track sag
3. Reduce tension
4. Inspect for binding
5. Check for debris

**Operator Action:**
- **STOP IMMEDIATELY**
- Reduce track tension
- Inspect for binding or debris
- Do not operate until corrected
- Contact maintenance if binding

##### T59 - Right Track Too Tight
**Description:** Tension > 85 kN  
**Severity:** Critical (Red)  
**Possible Causes:**
- Track extremely over-tightened
- Severe binding
- Component damage occurring
- Safety hazard

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Reduce tension immediately
3. Inspect for damage
4. Check all components
5. Requires immediate correction

**Operator Action:**
- **STOP IMMEDIATELY**
- Reduce tension immediately
- Inspect for component damage
- Tag machine "OUT OF SERVICE - OVER-TIGHT TRACK"
- Contact maintenance

##### T60 - Right Track Tension Fluctuating
**Description:** Tension varies >10 kN rapidly  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Tension cylinder problem
- Hydraulic pressure unstable
- Track binding intermittently
- Sensor malfunction

**Troubleshooting Steps:**
1. Check tension cylinder
2. Verify hydraulic pressure
3. Inspect for binding
4. Test sensor
5. Check track condition

**Operator Action:**
- Reduce travel speed
- Monitor tension
- Inspect track operation
- Schedule service

#### T70-T76: Track Synchronization Issues

##### T70 - Track Speed Mismatch
**Description:** Left vs Right speed difference > 0.5 km/h  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track tension imbalance
- Track motor problem
- Control valve issue
- Track slipping
- Uneven ground

**Troubleshooting Steps:**
1. Check track tensions
2. Verify ground conditions
3. Test track motors
4. Inspect control valves
5. Check for slipping

**Operator Action:**
- Check track tensions
- Reduce travel speed
- Avoid uneven terrain
- Monitor machine tracking
- Schedule service if persists

##### T71 - Track Tension Imbalance
**Description:** Left vs Right tension difference > 10 kN  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Unequal track adjustment
- One track stretched more
- Tension cylinder problem
- Uneven wear

**Troubleshooting Steps:**
1. Measure both track sags
2. Adjust to equal tension
3. Check tension cylinders
4. Inspect track wear
5. Verify equal adjustment

**Operator Action:**
- Check both track tensions
- Adjust to equal values
- Monitor machine tracking
- Schedule service

##### T72 - Track System Asymmetric
**Description:** Multiple imbalances detected  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Multiple track issues
- Uneven wear
- Component problems
- Adjustment needed

**Troubleshooting Steps:**
1. Check all track parameters
2. Adjust tensions equally
3. Inspect for wear
4. Test track motors
5. Verify alignment

**Operator Action:**
- Perform complete track inspection
- Adjust tensions
- Monitor operation closely
- Schedule comprehensive service

##### T73 - Left Track Binding
**Description:** High tension with low speed  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Debris in track
- Damaged roller
- Bent track frame
- Seized roller bearing
- Track misalignment

**Troubleshooting Steps:**
1. Stop and inspect left track
2. Remove debris
3. Check all rollers
4. Inspect track frame
5. Verify alignment

**Operator Action:**
- Stop and inspect immediately
- Remove any debris
- Check for damaged components
- Do not force operation
- Contact maintenance if binding persists

##### T74 - Right Track Binding
**Description:** High tension with low speed  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Debris in track
- Damaged roller
- Bent track frame
- Seized roller bearing
- Track misalignment

**Troubleshooting Steps:**
1. Stop and inspect right track
2. Remove debris
3. Check all rollers
4. Inspect track frame
5. Verify alignment

**Operator Action:**
- Stop and inspect immediately
- Remove any debris
- Check for damaged components
- Do not force operation
- Contact maintenance if binding persists

##### T75 - Track Alignment Issue
**Description:** Consistent speed mismatch  
**Severity:** Warning (Yellow)  
**Possible Causes:**
- Track misalignment
- Unequal track wear
- Frame damage
- Idler misalignment
- Sprocket wear

**Troubleshooting Steps:**
1. Inspect track alignment
2. Check idler positions
3. Inspect sprockets
4. Verify frame condition
5. Measure track wear

**Operator Action:**
- Reduce travel speed
- Avoid turning on slopes
- Monitor machine tracking
- Schedule alignment service

##### T76 - Track Control System Fault
**Description:** Unable to synchronize tracks  
**Severity:** Critical (Red)  
**Possible Causes:**
- Control system failure
- Hydraulic system problem
- Track motor failure
- Control valve stuck
- ECM communication error

**Troubleshooting Steps:**
1. **STOP IMMEDIATELY**
2. Check hydraulic pressure
3. Test control valves
4. Inspect track motors
5. Check ECM connections

**Operator Action:**
- **STOP IMMEDIATELY**
- Do not attempt travel
- Check hydraulic system
- Tag machine "OUT OF SERVICE - TRACK CONTROL FAULT"
- Contact maintenance immediately

### 8.4 Track System Troubleshooting

#### Quick Diagnostic Guide

**SYMPTOM: Machine Won't Travel**
Possible Codes: T02, T11, T76  
Check:
1. Parking brake - must be released
2. Hydraulic pressure - must be adequate
3. Track motors - test operation
4. Control valves - verify function
5. Final drives - check oil level

**SYMPTOM: Machine Tracks Poorly**
Possible Codes: T70, T71, T72, T75  
Check:
1. Track tensions - adjust to equal
2. Track wear - inspect both sides
3. Sprockets - check for wear
4. Idlers - verify alignment
5. Rollers - inspect for damage

**SYMPTOM: Track Too Loose**
Possible Codes: T21, T22, T23, T31, T32, T33  
Check:
1. Track sag - measure at midpoint
2. Tension cylinder - check for leaks
3. Idler position - verify adjustment
4. Track stretch - may need replacement
5. Hydraulic pressure - must be adequate

**SYMPTOM: Track Too Tight**
Possible Codes: T50, T51, T52, T57, T58, T59  
Check:
1. Track sag - should be 30-50mm
2. Tension adjustment - reduce if needed
3. Binding - inspect for debris
4. Rollers - check for seizure
5. Frame - inspect for damage

#### Track System Maintenance

**DAILY CHECKS:**
- Check track tension (sag)
- Inspect tracks for damage
- Check for debris in tracks
- Inspect track pads
- Check for oil leaks at final drives

**WEEKLY CHECKS:**
- Detailed track inspection
- Check all rollers for damage
- Inspect idlers and sprockets
- Check track frame condition
- Verify equal track tensions
- Inspect track pins and bushings

**250-HOUR SERVICE:**
- Adjust track tensions
- Lubricate track pins (if applicable)
- Inspect sprockets for wear
- Check roller bearings
- Inspect idler bearings
- Check final drive oil level

**500-HOUR SERVICE:**
- Change final drive oil
- Inspect track chains thoroughly
- Check sprocket wear
- Inspect all rollers and idlers
- Verify track frame condition
- Measure track wear

**TRACK ADJUSTMENT PROCEDURE:**
1. Park on level, firm ground
2. Measure track sag at midpoint
3. Proper sag: 30-50mm
4. Add grease to tension cylinder if too loose
5. Release grease if too tight
6. Recheck sag after adjustment
7. Adjust both tracks equally

---

*End of Section 8*

**Next:** Section 9 - Maintenance

## Section 9: Maintenance

### 9.1 Maintenance Schedule

#### Daily Maintenance (Before Each Shift)

**VISUAL INSPECTION:**
- [ ] Walk-around inspection for damage or leaks
- [ ] Check engine oil level
- [ ] Check coolant level in expansion tank
- [ ] Check hydraulic fluid level
- [ ] Check fuel level
- [ ] Inspect tracks for damage
- [ ] Check track tension (sag)
- [ ] Drain water from fuel separator
- [ ] Inspect for loose bolts or damaged guards

**FUNCTIONAL CHECKS:**
- [ ] Test all gauges and indicators
- [ ] Test horn and backup alarm
- [ ] Test all hydraulic functions
- [ ] Test travel controls
- [ ] Test parking brake

#### Weekly Maintenance (50 Hours)

- [ ] Detailed leak inspection (oil, coolant, hydraulic, fuel)
- [ ] Check air filter restriction indicator
- [ ] Inspect all hoses for damage or wear
- [ ] Check battery electrolyte level and connections
- [ ] Lubricate all grease points (see Section 9.3)
- [ ] Inspect track pads and pins
- [ ] Check sprockets and idlers for wear
- [ ] Inspect bucket teeth and cutting edge
- [ ] Clean radiator fins
- [ ] Check hydraulic filter restriction indicator

#### 250-Hour Service (Monthly)

**ENGINE SYSTEM:**
- [ ] Change engine oil and filter
- [ ] Inspect air filter, replace if needed
- [ ] Check fan belt tension and condition
- [ ] Inspect turbocharger for leaks
- [ ] Check engine mounts

**FUEL SYSTEM:**
- [ ] Replace primary fuel filter
- [ ] Drain water separator
- [ ] Inspect fuel lines and connections
- [ ] Clean fuel tank breather

**COOLING SYSTEM:**
- [ ] Check coolant concentration
- [ ] Inspect all hoses and clamps
- [ ] Check water pump for leaks
- [ ] Test thermostat operation

**HYDRAULIC SYSTEM:**
- [ ] Check hydraulic filter restriction
- [ ] Inspect all cylinders for leaks
- [ ] Check cylinder rod condition
- [ ] Inspect all hoses and connections
- [ ] Lubricate cylinder pins

**TRACK SYSTEM:**
- [ ] Adjust track tensions
- [ ] Inspect sprockets for wear
- [ ] Check all rollers and idlers
- [ ] Check final drive oil level
- [ ] Inspect track frame

**GENERAL:**
- [ ] Lubricate all grease points
- [ ] Check all fluid levels
- [ ] Inspect electrical system
- [ ] Test all safety devices
- [ ] Update service records

#### 500-Hour Service (Quarterly)

**ALL 250-HOUR ITEMS PLUS:**
- [ ] Replace air filter element
- [ ] Replace secondary fuel filter
- [ ] Replace hydraulic return filter
- [ ] Inspect and clean hydraulic tank breather
- [ ] Change final drive oil (both sides)
- [ ] Inspect swing bearing and motor
- [ ] Check control valve operation
- [ ] Inspect boom, arm, and bucket pins
- [ ] Check structural welds for cracks
- [ ] Pressure test cooling system
- [ ] Test battery and charging system
- [ ] Inspect cab mounts and isolators

#### 1000-Hour Service (Semi-Annual)

**ALL 500-HOUR ITEMS PLUS:**
- [ ] Change hydraulic oil and filter
- [ ] Replace hydraulic suction filter
- [ ] Inspect hydraulic pumps
- [ ] Test relief valve settings
- [ ] Valve adjustment (if required)
- [ ] Inspect turbocharger
- [ ] Clean fuel injectors
- [ ] Inspect starter and alternator
- [ ] Check swing bearing bolts
- [ ] Inspect bucket and attachment
- [ ] NDT inspection of critical welds
- [ ] Comprehensive system diagnostics

#### 2000-Hour Service (Annual)

**ALL 1000-HOUR ITEMS PLUS:**
- [ ] Replace coolant
- [ ] Replace all coolant hoses
- [ ] Replace thermostat
- [ ] Inspect water pump bearings
- [ ] Engine compression test
- [ ] Inspect cylinder heads
- [ ] Replace all hydraulic hoses
- [ ] Overhaul hydraulic cylinders
- [ ] Inspect track chains thoroughly
- [ ] Replace worn track components
- [ ] Inspect and service slew ring
- [ ] Complete structural inspection
- [ ] Update all service records

### 9.2 Routine Maintenance Procedures

#### Checking Engine Oil Level

1. Park on level ground
2. Shut down engine
3. Wait 5 minutes for oil to drain
4. Remove dipstick and wipe clean
5. Reinsert dipstick fully
6. Remove and check level
7. Add oil if below ADD mark
8. Do not overfill above FULL mark

**Oil Specification:** SAE 15W-40, API CI-4 or higher

#### Checking Coolant Level

1. Park on level ground
2. Allow engine to cool completely
3. Check level in expansion tank
4. Level should be between MIN and MAX marks
5. Add coolant if below MIN mark
6. **NEVER** remove radiator cap when hot

**Coolant Specification:** Ethylene glycol, 50/50 mix

#### Checking Hydraulic Fluid Level

1. Park on level ground
2. Lower bucket to ground
3. Retract all cylinders
4. Shut down engine
5. Check sight glass on hydraulic tank
6. Level should be between MIN and MAX marks
7. Add fluid if below MIN mark

**Hydraulic Fluid Specification:** ISO VG 46

#### Draining Water from Fuel Separator

**DAILY PROCEDURE:**
1. Place container under drain valve
2. Open drain valve
3. Drain until clean fuel appears
4. Close drain valve
5. Dispose of water properly

#### Adjusting Track Tension

1. Park on level, firm ground
2. Measure track sag at midpoint between rollers
3. Proper sag: 30-50mm
4. **To Tighten:** Add grease to tension cylinder
5. **To Loosen:** Release grease from tension cylinder
6. Recheck sag after adjustment
7. Adjust both tracks equally

#### Replacing Air Filter

1. Open engine compartment
2. Remove air filter cover
3. Remove old filter element
4. Clean filter housing
5. Inspect new filter for damage
6. Install new filter element
7. Replace cover and secure
8. Reset restriction indicator

**Filter Specification:** OkTank P/N AF-3000

### 9.3 Lubrication Points

#### Grease Specifications

**Type:** NLGI Grade 2, lithium-based grease  
**Temperature Range:** -20°C to +130°C  
**Water Resistance:** Excellent

#### Lubrication Points (50-Hour Interval)

**BOOM:**
- Boom foot pins (2 points, 3 shots each)
- Boom cylinder pins (4 points, 2 shots each)

**ARM:**
- Boom-to-arm pins (2 points, 3 shots each)
- Arm cylinder pins (4 points, 2 shots each)

**BUCKET:**
- Arm-to-bucket pins (2 points, 3 shots each)
- Bucket cylinder pins (4 points, 2 shots each)
- Bucket linkage pins (4 points, 2 shots each)

**SWING:**
- Swing bearing (4 points, 5 shots each)
- Swing motor mounting (2 points, 2 shots each)

**TRACKS:**
- Idler bearings (2 points, 3 shots each)
- Track roller bearings (14 points, 2 shots each)

**TOTAL GREASE POINTS:** 44  
**TOTAL GREASE REQUIRED:** ~500g per service

### 9.4 Service Records

#### Service Log Template

**Machine Information:**
- Model: OkTank-3000
- Serial Number: _______________
- Machine ID: _______________

**Service Record:**
- Date: _______________
- Operating Hours: _______________
- Service Type: _______________
- Technician: _______________

**Work Performed:**
- [ ] Oil change
- [ ] Filter replacements
- [ ] Fluid level checks
- [ ] Lubrication
- [ ] Inspections
- [ ] Repairs
- [ ] Adjustments

**Parts Used:**
- Part Number: _______________ Qty: ___
- Part Number: _______________ Qty: ___
- Part Number: _______________ Qty: ___

**Diagnostic Codes Present:**
- Code: _______________ Action: _______________
- Code: _______________ Action: _______________

**Notes:**
_________________________________________________
_________________________________________________

**Next Service Due:** _______________ hours

---

## Section 10: Diagnostic System

### 10.1 Diagnostic Display Overview

The OkTank-3000 features an integrated diagnostic display that shows real-time system status, active alarms, and diagnostic codes.

#### Display Elements

**MAIN SCREEN:**
- Engine RPM gauge
- Engine temperature gauge
- Oil pressure gauge
- Hydraulic pressure gauge
- Fuel level gauge
- Operating hours meter

**ALARM INDICATORS:**
- Blue: Informational
- Yellow: Warning
- Orange: Alert
- Red: Critical

**DIAGNOSTIC CODE DISPLAY:**
- Shows active codes
- Displays code description
- Indicates severity level
- Provides basic troubleshooting guidance

### 10.2 Code Priority and Response Matrix

#### Immediate Shutdown Required (RED - Critical)

**ENGINE CODES:**
- E06: Engine RPM Critical High
- E08: Engine Stall Detected
- E44: Engine Temp Critical High
- E45: Engine Overheating Imminent

**OIL CODES:**
- O22: Oil Pressure Critical Low
- O23: Oil Pressure Very Low
- O24: Oil Pressure Zero
- O26: Oil Pressure Drop Detected
- O43: Oil Temp Critical High
- O62: Oil Level Critical Low
- O63: Oil Level Very Low

**COOLANT CODES:**
- C43: Coolant Temp Critical High
- C44: Coolant Temp Very High
- C46: Coolant System Overheating
- C62: Coolant Level Critical Low
- C63: Coolant Level Very Low
- C67: Coolant System Pressure Loss

**HYDRAULIC CODES:**
- H22: Hydraulic Pressure Critical Low
- H23: Hydraulic Pressure Very Low
- H32: Hydraulic Pump Pressure Critical Low
- H33: Hydraulic Pump Pressure Very Low
- H34: Hydraulic Pump Not Building Pressure
- H43: Hydraulic Fluid Temp Critical High
- H44: Hydraulic Fluid Temp Very High
- H51: Hydraulic Pressure Critical High
- H54: Hydraulic Pump Overpressure
- H62: Hydraulic Fluid Level Critical Low
- H63: Hydraulic Fluid Level Very Low

**TRACK CODES:**
- T22: Left Track Tension Critical Low
- T23: Left Track Too Loose
- T32: Right Track Tension Critical Low
- T33: Right Track Too Loose
- T51: Left Track Tension Critical High
- T52: Left Track Too Tight
- T58: Right Track Tension Critical High
- T59: Right Track Too Tight
- T76: Track Control System Fault

#### Stop and Investigate (ORANGE - Alert)

**FUEL CODES:**
- F22: Fuel Level Critical Low
- F23: Fuel Level Very Low

**All "Leak Suspected" Codes:**
- O65: Oil Leak Suspected
- C65: Coolant Leak Suspected
- H65: Hydraulic Leak Suspected

**All "Dropping Fast" Codes:**
- O64: Oil Level Dropping Fast
- C64: Coolant Level Dropping Fast
- H64: Hydraulic Fluid Level Dropping Fast

#### Complete Task Then Service (YELLOW - Warning)

**All "High Warning" Codes:**
- E43: Engine Temp High Warning
- O42: Oil Temp High Warning
- C42: Coolant Temp High Warning
- H42: Hydraulic Fluid Temp High Warning

**All "Low Warning" Codes:**
- O21: Oil Pressure Low Warning
- C61: Coolant Level Low Warning
- H21: Hydraulic Pressure Low Warning

#### Monitor and Schedule Maintenance (BLUE - Info)

**Maintenance Due Codes:**
- E11: Maintenance Due - 250 Hours
- E12: Maintenance Due - 500 Hours
- E13: Maintenance Due - 1000 Hours

**All Sensor Error Codes:**
- E01, E40, O20, O40, O60, C40, C60, F20, F30
- H20, H30, H01, H40, H60
- T01, T10, T20, T30

### 10.3 Multi-System Failure Scenarios

#### Scenario 1: Engine Overheating

**Primary Code:** E44 (Engine Temp Critical High)  
**Related Codes:**
- C42 (Coolant Temp High Warning)
- O42 (Oil Temp High Warning)
- H42 (Hydraulic Fluid Temp High Warning)

**Root Cause:** Cooling system failure  
**Action:**
1. Shutdown immediately
2. Allow complete cooling
3. Check coolant level
4. Inspect cooling system
5. Do not restart until repaired

#### Scenario 2: Low Oil Pressure

**Primary Code:** O22 (Oil Pressure Critical Low)  
**Related Codes:**
- O62 (Oil Level Critical Low)
- E43 (Engine Temp High Warning)

**Root Cause:** Low oil level or oil leak  
**Action:**
1. Stop engine immediately
2. Check oil level
3. Inspect for oil leaks
4. Add oil if low and no leak
5. Do not restart if leak present

#### Scenario 3: Hydraulic System Failure

**Primary Code:** H22 (Hydraulic Pressure Critical Low)  
**Related Codes:**
- H32 (Hydraulic Pump Pressure Critical Low)
- H62 (Hydraulic Fluid Level Critical Low)
- H65 (Hydraulic Leak Suspected)

**Root Cause:** Major hydraulic leak  
**Action:**
1. Stop operation immediately
2. Check hydraulic fluid level
3. Inspect entire hydraulic system
4. Locate and repair leak
5. Do not operate until repaired

#### Scenario 4: Track Imbalance

**Primary Code:** T70 (Track Speed Mismatch)  
**Related Codes:**
- T71 (Track Tension Imbalance)
- T23 (Left Track Too Loose)
- T58 (Right Track Tension Critical High)

**Root Cause:** Unequal track tensions  
**Action:**
1. Stop and inspect tracks
2. Measure both track sags
3. Adjust tensions equally
4. Verify proper operation
5. Monitor during operation

### 10.4 Emergency Procedures

#### Engine Fire

1. **STOP IMMEDIATELY**
2. Shut down engine
3. Evacuate machine
4. Use fire extinguisher if safe
5. Call emergency services
6. Do not restart

#### Loss of Brakes

1. Reduce speed immediately
2. Use engine braking
3. Lower bucket to ground for drag
4. Avoid slopes
5. Stop in safe location
6. Tag machine "OUT OF SERVICE"

#### Hydraulic Hose Rupture

1. **STOP IMMEDIATELY**
2. Shut down engine
3. Stay clear of hydraulic spray
4. Allow pressure to bleed off
5. Inspect for injuries
6. Tag machine "OUT OF SERVICE"

#### Electrical Fire

1. **STOP IMMEDIATELY**
2. Disconnect battery if safe
3. Use CO2 extinguisher only
4. Do not use water
5. Evacuate if fire spreads
6. Call emergency services

---

## Appendices

### Appendix A: Diagnostic Code Quick Reference

**ENGINE SYSTEM (E##):**
- E01-E09: RPM Issues
- E10-E19: Operating Hours
- E40-E49: Temperature Issues

**OIL SYSTEM (O##):**
- O20-O26, O50-O51: Pressure Issues
- O40-O45: Temperature Issues
- O60-O66: Level Issues

**COOLANT SYSTEM (C##):**
- C40-C47: Temperature Issues
- C60-C67: Level Issues

**FUEL SYSTEM (F##):**
- F20-F26: Level Issues
- F30-F36: Consumption Issues

**HYDRAULIC SYSTEM (H##):**
- H01-H09, H55-H56: Pump RPM Issues
- H20-H25, H50-H52: System Pressure Issues
- H30-H35, H53-H54: Pump Pressure Issues
- H40-H46: Fluid Temperature Issues
- H60-H67: Fluid Level Issues

**TRACK SYSTEM (T##):**
- T01-T05, T55: Left Track Speed
- T10-T14, T56: Right Track Speed
- T20-T24, T50-T53: Left Track Tension
- T30-T34, T57-T60: Right Track Tension
- T70-T76: Track Synchronization

### Appendix B: Fluid Specifications

| Fluid Type | Specification | Capacity | Change Interval |
|------------|---------------|----------|-----------------|
| Engine Oil | SAE 15W-40, API CI-4+ | 28 L | 250 hours |
| Coolant | Ethylene glycol 50/50 | 45 L | 2000 hours |
| Hydraulic Oil | ISO VG 46 | 280 L | 1000 hours |
| Fuel | ULSD, Cetane 45+ | 380 L | As needed |
| Final Drive Oil | SAE 85W-140, API GL-5 | 2 × 4 L | 500 hours |
| Grease | NLGI Grade 2, Lithium | As needed | 50 hours |

### Appendix C: Torque Specifications

| Component | Torque (Nm) | Notes |
|-----------|-------------|-------|
| Track shoe bolts | 520 ± 50 | Use thread locker |
| Sprocket bolts | 450 ± 40 | Check after 50 hours |
| Idler mounting bolts | 380 ± 30 | |
| Swing bearing bolts | 850 ± 80 | Check after 100 hours |
| Boom foot pins | 650 ± 60 | |
| Cylinder mounting pins | 580 ± 50 | |
| Final drive bolts | 420 ± 40 | |
| Engine mounts | 180 ± 20 | |
| Hydraulic fittings | Hand tight + 1 turn | Do not overtighten |

### Appendix D: Wiring Diagrams

*Note: Detailed wiring diagrams are available in the separate Service Manual or from OkTank Technical Support.*

**Key Electrical Systems:**
- Starting and charging system
- Engine management system
- Hydraulic control system
- Diagnostic system
- Lighting and accessories

### Appendix E: Warranty Information

**STANDARD WARRANTY:**
- Duration: 12 months or 2000 operating hours (whichever comes first)
- Coverage: Parts and labor for manufacturing defects
- Exclusions: Normal wear items, abuse, improper maintenance

**EXTENDED WARRANTY:**
- Available for purchase
- Up to 36 months or 6000 hours
- Contact OkTank for details

**WARRANTY REQUIREMENTS:**
- Follow maintenance schedule
- Use OkTank-approved parts
- Keep complete service records
- Report defects promptly

**CONTACT INFORMATION:**
- Technical Support: 1-800-OKTANK-3
- Email: support@oktank-industries.com
- Web: www.oktank-industries.com
- Parts: parts@oktank-industries.com

---

## Document Revision History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | January 2025 | Initial release |
| 2.0 | June 2025 | Updated diagnostic codes |
| 3.0 | September 2025 | Added troubleshooting procedures |
| 3.2 | October 2025 | Current version - comprehensive update |

---

## End of Manual

**OkTank-3000 Excavator Operator's Manual**  
**Version 3.2 - October 2025**  
**© 2025 OkTank Heavy Industries**  
**All Rights Reserved**

For technical support, parts, or service:  
**1-800-OKTANK-3 (1-800-658-2653)**  
**support@oktank-industries.com**

*Keep this manual in the operator's cab at all times.*
