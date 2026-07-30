import json
import math
import random
import os

# Hannover road routes — GPS waypoints along major roads
# Each route is a list of (lat, lng) points. EVs interpolate between them.
ROUTES = [
    # A2 Autobahn (east-west through Hannover)
    [(52.3700, 9.6200), (52.3720, 9.6500), (52.3740, 9.6800), (52.3750, 9.7100),
     (52.3760, 9.7400), (52.3770, 9.7700), (52.3780, 9.8000), (52.3790, 9.8300)],
    # A7 Autobahn (north-south)
    [(52.4200, 9.7300), (52.4000, 9.7350), (52.3800, 9.7400), (52.3600, 9.7450),
     (52.3400, 9.7500), (52.3200, 9.7550), (52.3000, 9.7600), (52.2800, 9.7650)],
    # Messeschnellweg (to fairground)
    [(52.3900, 9.7200), (52.3800, 9.7300), (52.3700, 9.7400), (52.3600, 9.7500),
     (52.3500, 9.7600), (52.3400, 9.7700), (52.3300, 9.7800), (52.3200, 9.7900)],
    # B6 through city center
    [(52.3750, 9.7000), (52.3740, 9.7150), (52.3730, 9.7300), (52.3720, 9.7450),
     (52.3710, 9.7600), (52.3700, 9.7750), (52.3690, 9.7900), (52.3680, 9.8050)],
    # Ring road (Cityring)
    [(52.3780, 9.7300), (52.3800, 9.7400), (52.3790, 9.7500), (52.3760, 9.7550),
     (52.3730, 9.7500), (52.3720, 9.7400), (52.3740, 9.7300), (52.3780, 9.7300)],
]

def interpolate_route(route, num_points):
    """Generate num_points GPS positions along a route, looping back and forth."""
    total_segments = len(route) - 1
    points = []
    for i in range(num_points):
        # Ping-pong along the route
        cycle = (i / (num_points / 4)) % 2  # 0->1->0->1
        if cycle <= 1:
            t = cycle
        else:
            t = 2 - cycle
        pos = t * total_segments
        seg = min(int(pos), total_segments - 1)
        frac = pos - seg
        lat = route[seg][0] + (route[seg + 1][0] - route[seg][0]) * frac
        lng = route[seg][1] + (route[seg + 1][1] - route[seg][1]) * frac
        # Add small random jitter for lane variation
        lat += random.gauss(0, 0.0003)
        lng += random.gauss(0, 0.0003)
        points.append((round(lat, 8), round(lng, 8)))
    return points

def generate_ev_telemetry(ev_index, num_lines=720):
    """Generate telemetry for one EV."""
    random.seed(ev_index * 42)
    route = ROUTES[ev_index % len(ROUTES)]
    # Offset start position along route
    offset = (ev_index * 37) % num_lines
    gps_points = interpolate_route(route, num_lines)
    # Rotate by offset so each EV starts at different position
    gps_points = gps_points[offset:] + gps_points[:offset]

    lines = []
    soc = random.uniform(60, 95)  # State of charge
    speed_base = random.uniform(60, 120)  # km/h base speed

    for i in range(num_lines):
        # Speed varies sinusoidally (highway driving pattern)
        speed = speed_base + 20 * math.sin(i * 0.02) + random.gauss(0, 3)
        speed = max(20, min(160, speed))
        rpm = speed * 55  # Motor RPM roughly proportional to speed

        # SOC slowly decreases, recharges periodically
        soc -= random.uniform(0.01, 0.05)
        if soc < 15:
            soc = random.uniform(80, 95)  # Simulated fast charge

        # Battery
        battery_voltage = 350 + (soc / 100) * 50  # 350-400V
        battery_temp = 25 + speed * 0.08 + random.gauss(0, 1)
        battery_current = speed * 1.2 + random.gauss(0, 5)
        battery_health = round(random.uniform(94, 99), 1)

        # Charging (idle when driving)
        charging_status = "discharging"
        charge_rate = 0
        time_to_full = 0

        # Thermal
        coolant_temp = 28 + speed * 0.06 + random.gauss(0, 0.5)
        coolant_flow = 5 + speed * 0.03 + random.gauss(0, 0.3)
        cooling_active = battery_temp > 35

        # Front motor
        front_power = speed * 0.4 + random.gauss(0, 2)
        front_torque = front_power * 3.5 + random.gauss(0, 5)
        front_temp = 40 + speed * 0.12 + random.gauss(0, 1)

        # Rear motors (combined output, split evenly)
        rear_power = speed * 0.8 + random.gauss(0, 3)
        rear_torque = rear_power * 3.5 + random.gauss(0, 5)
        rear_temp = 42 + speed * 0.13 + random.gauss(0, 1)

        # Inverter
        inverter_temp = 35 + speed * 0.1 + random.gauss(0, 0.8)
        inverter_eff = 96 - speed * 0.01 + random.gauss(0, 0.3)
        inverter_voltage = battery_voltage

        # Brakes
        brake_pressure = max(0, 20 + random.gauss(0, 5))
        brake_pad_wear = round(random.uniform(70, 95), 1)
        regen_active = speed > 30

        # Tires
        tire_pressure_base = 36 + random.gauss(0, 0.3)
        tire_temp_base = 25 + speed * 0.15 + random.gauss(0, 1)

        lat, lng = gps_points[i]

        line = {
            "timestamp": f"2025-10-29T{i // 720:02d}:{(i % 720) // 12:02d}:{(i * 5) % 60:02d}.000Z",
            "machineId": f"EV-{str(ev_index + 1).zfill(3)}",
            "type": "Oktank EV",
            "location": f"{lat}, {lng}",
            "battery": {
                "soc": round(soc, 1),
                "voltage": round(battery_voltage, 1),
                "temperature": round(battery_temp, 1),
                "health": battery_health,
            },
            "charging": {
                "status": charging_status,
                "chargeRate": round(charge_rate, 1),
                "timeToFull": round(time_to_full, 1),
                "cycles": random.randint(200, 800),
            },
            "thermal": {
                "coolantTemp": round(coolant_temp, 1),
                "flowRate": round(coolant_flow, 1),
                "coolingActive": cooling_active,
            },
            "frontMotor": {
                "rpm": round(rpm, 0),
                "torque": round(front_torque, 1),
                "temperature": round(front_temp, 1),
                "power": round(front_power, 1),
            },
            "rearMotors": {
                "rpm": round(rpm * 1.05, 0),
                "torque": round(rear_torque, 1),
                "temperature": round(rear_temp, 1),
                "power": round(rear_power, 1),
            },
            "inverter": {
                "temperature": round(inverter_temp, 1),
                "efficiency": round(min(99, max(88, inverter_eff)), 1),
                "inputVoltage": round(inverter_voltage, 1),
            },
            "brakes": {
                "pressure": round(brake_pressure, 1),
                "padWear": brake_pad_wear,
                "regenActive": regen_active,
            },
            "frontTires": {
                "pressure": round(tire_pressure_base, 1),
                "temperature": round(tire_temp_base, 1),
            },
            "rearTires": {
                "pressure": round(tire_pressure_base + 0.5, 1),
                "temperature": round(tire_temp_base + 2, 1),
            },
        }
        lines.append(json.dumps(line))

    return lines

if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "..", "data")
    os.makedirs(out_dir, exist_ok=True)
    for i in range(20):
        name = f"ev-{str(i + 1).zfill(3)}"
        lines = generate_ev_telemetry(i)
        path = os.path.join(out_dir, f"{name}.jsonl")
        with open(path, "w") as f:
            f.write("\n".join(lines) + "\n")
        print(f"Generated {path} ({len(lines)} lines)")
    print("Done.")
