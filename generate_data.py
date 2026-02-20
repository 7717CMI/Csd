"""
Generate market data JSON files for India Glass Bottle Market Dashboard.
6 Segment Types:
  1. By Bottle Type (flat)
  2. By Capacity (Size) (hierarchical: Beer Bottle Size / CSD Bottle Size)
  3. By Distribution Channel (flat)
  4. By Color (flat)
  5. By Price Segment (flat)
  6. By Beverage Type (hierarchical: Beer / CSD)
Geography: India > North India, South India, West India, East India
"""
import json

YEARS = list(range(2021, 2034))  # 2021 to 2033


def grow(base, rate, years=None):
    """Generate time series with compound growth."""
    return {str(YEARS[i]): round(base * ((1 + rate) ** i), 1) for i in range(len(YEARS))}


def add_series(*series_list):
    """Add multiple time series together."""
    result = {}
    for y in YEARS:
        result[str(y)] = round(sum(s.get(str(y), 0) for s in series_list), 1)
    return result


# ========== INDIA TOTAL MARKET ==========
INDIA_TOTAL_VALUE_2021 = 2500.0
INDIA_CAGR = 0.07

# ========== REGIONAL SHARES ==========
REGION_SHARES = {
    "North India": 0.30,
    "South India": 0.25,
    "West India": 0.30,
    "East India": 0.15,
}

REGION_CAGRS = {
    "North India": 0.068,
    "South India": 0.075,
    "West India": 0.072,
    "East India": 0.065,
}

# ========== 1. BY BOTTLE TYPE (flat) ==========
BOTTLE_TYPE = {
    "Returnable Glass Bottles (RGB)": {"share": 0.62, "cagr": 0.055},
    "Non-Returnable / One-Way Bottles": {"share": 0.38, "cagr": 0.095},
}

# ========== 2. BY CAPACITY (SIZE) (hierarchical) ==========
CAPACITY_BEER_SHARE = 0.55
CAPACITY_CSD_SHARE = 0.45

BEER_SIZES = {
    "330 ml": {"share": 0.12, "cagr": 0.085},
    "500 ml": {"share": 0.18, "cagr": 0.075},
    "650 ml": {"share": 0.50, "cagr": 0.065},
    "Above 650 ml": {"share": 0.20, "cagr": 0.060},
}

CSD_SIZES = {
    "200 ml": {"share": 0.15, "cagr": 0.080},
    "250 ml": {"share": 0.22, "cagr": 0.075},
    "300 ml": {"share": 0.28, "cagr": 0.070},
    "500 ml": {"share": 0.25, "cagr": 0.065},
    "Above 500 ml": {"share": 0.10, "cagr": 0.060},
}

# ========== 3. BY DISTRIBUTION CHANNEL (flat) ==========
DISTRIBUTION = {
    "Direct": {"share": 0.38, "cagr": 0.065},
    "Indirect (Via Distributors)": {"share": 0.62, "cagr": 0.073},
}

# ========== 4. BY COLOR (flat) ==========
COLOR = {
    "Flint (Clear)": {"share": 0.30, "cagr": 0.080},
    "Amber": {"share": 0.40, "cagr": 0.060},
    "Green": {"share": 0.15, "cagr": 0.075},
    "Blue": {"share": 0.08, "cagr": 0.090},
    "Others": {"share": 0.07, "cagr": 0.065},
}

# ========== 5. BY PRICE SEGMENT (flat) ==========
PRICE_SEGMENT = {
    "Economy": {"share": 0.45, "cagr": 0.055},
    "Mass Premium": {"share": 0.35, "cagr": 0.075},
    "Premium / Super Premium": {"share": 0.20, "cagr": 0.095},
}

# ========== 6. BY BEVERAGE TYPE (hierarchical) ==========
BEVERAGE_BEER_SHARE = 0.52
BEVERAGE_CSD_SHARE = 0.48

BEER_TYPES = {
    "Strong Beer": {"share": 0.45, "cagr": 0.065},
    "Mild / Lager Beer": {"share": 0.35, "cagr": 0.070},
    "Premium / Craft Beer": {"share": 0.20, "cagr": 0.095},
}

CSD_TYPES = {
    "Cola": {"share": 0.40, "cagr": 0.060},
    "Lemon-Lime": {"share": 0.25, "cagr": 0.075},
    "Orange": {"share": 0.20, "cagr": 0.070},
    "Flavoured / Regional Variants": {"share": 0.15, "cagr": 0.090},
}

# ========== VOLUME DATA ==========
INDIA_TOTAL_VOLUME_2021 = 15000.0
VOLUME_CAGR = 0.055


def build_flat_segment(geo_base, geo_cagr, segment_config):
    """Build a flat segment (no hierarchy)."""
    data = {}
    for seg_name, seg_info in segment_config.items():
        base = geo_base * seg_info["share"]
        adj_cagr = seg_info["cagr"] + (geo_cagr - INDIA_CAGR) * 0.5
        data[seg_name] = grow(base, adj_cagr)
    return data


def build_hierarchical_segment(geo_base, geo_cagr, parent_configs):
    """Build a hierarchical segment (parent -> children).
    parent_configs: list of (parent_name, parent_share, children_dict)
    """
    data = {}
    for parent_name, parent_share, children in parent_configs:
        parent_base = geo_base * parent_share
        parent_data = {}
        child_series_list = []
        for child_name, child_info in children.items():
            child_base = parent_base * child_info["share"]
            adj_cagr = child_info["cagr"] + (geo_cagr - INDIA_CAGR) * 0.5
            child_series = grow(child_base, adj_cagr)
            parent_data[child_name] = child_series
            child_series_list.append(child_series)
        # Parent total = sum of children
        parent_total = add_series(*child_series_list)
        for y in YEARS:
            parent_data[str(y)] = parent_total[str(y)]
        data[parent_name] = parent_data
    return data


def generate_all_segments_value(geo_base, geo_cagr):
    """Generate all 6 segment types for a geography (value data)."""
    data = {}

    # 1. By Bottle Type (flat)
    data["By Bottle Type"] = build_flat_segment(geo_base, geo_cagr, BOTTLE_TYPE)

    # 2. By Capacity (Size) (hierarchical)
    data["By Capacity (Size)"] = build_hierarchical_segment(geo_base, geo_cagr, [
        ("Beer Bottle Size", CAPACITY_BEER_SHARE, BEER_SIZES),
        ("CSD Bottle Size", CAPACITY_CSD_SHARE, CSD_SIZES),
    ])

    # 3. By Distribution Channel (flat)
    data["By Distribution Channel"] = build_flat_segment(geo_base, geo_cagr, DISTRIBUTION)

    # 4. By Color (flat)
    data["By Color"] = build_flat_segment(geo_base, geo_cagr, COLOR)

    # 5. By Price Segment (flat)
    data["By Price Segment"] = build_flat_segment(geo_base, geo_cagr, PRICE_SEGMENT)

    # 6. By Beverage Type (hierarchical)
    data["By Beverage Type"] = build_hierarchical_segment(geo_base, geo_cagr, [
        ("Beer", BEVERAGE_BEER_SHARE, BEER_TYPES),
        ("Carbonated Soft Drinks (CSD)", BEVERAGE_CSD_SHARE, CSD_TYPES),
    ])

    return data


def generate_all_segments_volume(geo_base_vol, geo_cagr_vol):
    """Generate all 6 segment types for a geography (volume data).
    Volume CAGRs are offset lower than value CAGRs.
    """
    vol_offset = -0.015  # volume grows slower

    def vol_flat(segment_config):
        data = {}
        for seg_name, seg_info in segment_config.items():
            base = geo_base_vol * seg_info["share"]
            adj_cagr = max((seg_info["cagr"] + vol_offset) + (geo_cagr_vol - VOLUME_CAGR) * 0.5, 0.02)
            data[seg_name] = grow(base, adj_cagr)
        return data

    def vol_hierarchical(parent_configs):
        data = {}
        for parent_name, parent_share, children in parent_configs:
            parent_base = geo_base_vol * parent_share
            parent_data = {}
            child_series_list = []
            for child_name, child_info in children.items():
                child_base = parent_base * child_info["share"]
                adj_cagr = max((child_info["cagr"] + vol_offset) + (geo_cagr_vol - VOLUME_CAGR) * 0.5, 0.02)
                child_series = grow(child_base, adj_cagr)
                parent_data[child_name] = child_series
                child_series_list.append(child_series)
            parent_total = add_series(*child_series_list)
            for y in YEARS:
                parent_data[str(y)] = parent_total[str(y)]
            data[parent_name] = parent_data
        return data

    data = {}
    data["By Bottle Type"] = vol_flat(BOTTLE_TYPE)
    data["By Capacity (Size)"] = vol_hierarchical([
        ("Beer Bottle Size", CAPACITY_BEER_SHARE, BEER_SIZES),
        ("CSD Bottle Size", CAPACITY_CSD_SHARE, CSD_SIZES),
    ])
    data["By Distribution Channel"] = vol_flat(DISTRIBUTION)
    data["By Color"] = vol_flat(COLOR)
    data["By Price Segment"] = vol_flat(PRICE_SEGMENT)
    data["By Beverage Type"] = vol_hierarchical([
        ("Beer", BEVERAGE_BEER_SHARE, BEER_TYPES),
        ("Carbonated Soft Drinks (CSD)", BEVERAGE_CSD_SHARE, CSD_TYPES),
    ])
    return data


def main():
    # ========== VALUE DATA ==========
    value_data = {}

    # India (top level)
    india_value = generate_all_segments_value(INDIA_TOTAL_VALUE_2021, INDIA_CAGR)

    # Add "By Region" segment type to India
    india_value["By Region"] = {}
    for region, share in REGION_SHARES.items():
        region_base = INDIA_TOTAL_VALUE_2021 * share
        region_cagr = REGION_CAGRS[region]
        india_value["By Region"][region] = grow(region_base, region_cagr)

    value_data["India"] = india_value

    # Regional geographies
    for region, share in REGION_SHARES.items():
        region_base_value = INDIA_TOTAL_VALUE_2021 * share
        region_cagr = REGION_CAGRS[region]
        value_data[region] = generate_all_segments_value(region_base_value, region_cagr)

    # ========== VOLUME DATA ==========
    volume_data = {}

    # India (top level)
    india_volume = generate_all_segments_volume(INDIA_TOTAL_VOLUME_2021, VOLUME_CAGR)

    # Add "By Region" to India volume
    india_volume["By Region"] = {}
    for region, share in REGION_SHARES.items():
        region_base = INDIA_TOTAL_VOLUME_2021 * share
        region_cagr = max(REGION_CAGRS[region] - 0.015, 0.02)
        india_volume["By Region"][region] = grow(region_base, region_cagr)

    volume_data["India"] = india_volume

    # Regional volume
    for region, share in REGION_SHARES.items():
        region_base_volume = INDIA_TOTAL_VOLUME_2021 * share
        region_volume_cagr = max(REGION_CAGRS[region] - 0.015, 0.02)
        volume_data[region] = generate_all_segments_volume(region_base_volume, region_volume_cagr)

    # ========== SEGMENTATION ANALYSIS ==========
    segmentation = {
        "India": {
            "By Bottle Type": {
                "Returnable Glass Bottles (RGB)": {},
                "Non-Returnable / One-Way Bottles": {}
            },
            "By Capacity (Size)": {
                "Beer Bottle Size": {
                    "330 ml": {},
                    "500 ml": {},
                    "650 ml": {},
                    "Above 650 ml": {}
                },
                "CSD Bottle Size": {
                    "200 ml": {},
                    "250 ml": {},
                    "300 ml": {},
                    "500 ml": {},
                    "Above 500 ml": {}
                }
            },
            "By Distribution Channel": {
                "Direct": {},
                "Indirect (Via Distributors)": {}
            },
            "By Color": {
                "Flint (Clear)": {},
                "Amber": {},
                "Green": {},
                "Blue": {},
                "Others": {}
            },
            "By Price Segment": {
                "Economy": {},
                "Mass Premium": {},
                "Premium / Super Premium": {}
            },
            "By Beverage Type": {
                "Beer": {
                    "Strong Beer": {},
                    "Mild / Lager Beer": {},
                    "Premium / Craft Beer": {}
                },
                "Carbonated Soft Drinks (CSD)": {
                    "Cola": {},
                    "Lemon-Lime": {},
                    "Orange": {},
                    "Flavoured / Regional Variants": {}
                }
            },
            "By Region": {
                "North India": {},
                "South India": {},
                "West India": {},
                "East India": {}
            }
        }
    }

    # ========== WRITE FILES ==========
    with open("public/data/value.json", "w") as f:
        json.dump(value_data, f, indent=2)
    print(f"Written value.json ({len(json.dumps(value_data))} bytes)")

    with open("public/data/volume.json", "w") as f:
        json.dump(volume_data, f, indent=2)
    print(f"Written volume.json ({len(json.dumps(volume_data))} bytes)")

    with open("public/data/segmentation_analysis.json", "w") as f:
        json.dump(segmentation, f, indent=2)
    print(f"Written segmentation_analysis.json")

    # Print summary
    print("\n=== DATA SUMMARY ===")
    print(f"Years: {YEARS[0]} - {YEARS[-1]}")
    print(f"Geographies: India, North India, South India, West India, East India")
    print(f"Segment Types (6):")
    print(f"  1. By Bottle Type (flat, 2 items)")
    print(f"  2. By Capacity (Size) (hierarchical, 2 parents -> 9 children)")
    print(f"  3. By Distribution Channel (flat, 2 items)")
    print(f"  4. By Color (flat, 5 items)")
    print(f"  5. By Price Segment (flat, 3 items)")
    print(f"  6. By Beverage Type (hierarchical, 2 parents -> 7 children)")

    bt = india_value['By Bottle Type']
    total_2021 = bt['Returnable Glass Bottles (RGB)']['2021'] + bt['Non-Returnable / One-Way Bottles']['2021']
    total_2033 = bt['Returnable Glass Bottles (RGB)']['2033'] + bt['Non-Returnable / One-Way Bottles']['2033']
    print(f"\nIndia Total Value 2021: {total_2021:.1f} INR Crores")
    print(f"India Total Value 2033: {total_2033:.1f} INR Crores")


if __name__ == "__main__":
    main()
