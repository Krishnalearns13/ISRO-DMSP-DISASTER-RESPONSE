# ISRO-DMSP Agentic Disaster Response Command

An autonomous, multi-agent geospatial command center designed for *ISRO Disaster Management Support Programme (DMSP)* workflows. Built for *PromptWars x TechSpan (Hack2skill)* to transform multi-temporal satellite imagery into real-time rescue dispatch intelligence.

## Problem Statement Alignment
During cyclones, floods, and coastal inundation events, emergency responders face critical delays manually correlating pre/post-event satellite imagery with ground rescue logistics. This platform automates detection, georeferencing, hazard fusion, and P1/P2 rescue prioritization in a unified tactical interface.

## Key Features & 4-Agent Architecture
1. *Perception Agent:* Multi-temporal & multispectral satellite imagery analysis with automated SAR flood inundation masking and object detection.
2. *Georeferencing Agent:* Aligns detected anomalies to precise WGS84 coordinates and bounding polygons.
3. *Geospatial Fusion Agent:* Cross-references flood inundation zones against road networks (clear vs. blocked corridors) and critical infrastructure.
4. *Response Commander Agent:* Prioritizes high-severity rescues (e.g., stranded rooftop civilians) and generates actionable ambulance/airlift dispatch plans.
5. *Field GIS Interoperability:* One-click *GeoJSON* and *CSV* exports for immediate downstream integration.

## Security & Testing
- *Security:* Hardened HTTP headers (X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy, Permissions-Policy) via vercel.json; zero hardcoded secrets.
- *Testing:* Automated unit test suite (src/app.test.ts) runnable via npm test.
-
