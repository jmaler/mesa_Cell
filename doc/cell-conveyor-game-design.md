# Cell Conveyor - Complete Game Design

## Core Philosophy

**No clicking minigames.** Player success comes from smart layout, efficient connections, and good build order. It's a **builder/optimizer**, not a reaction game.

---

## Win Condition (Universal)

**Accumulate X resources** (e.g., "Produce 100 Proteins" or "Store 200 ATP")

- Good layout → finish in 2-3 minutes
- Mediocre layout → finish in 5-6 minutes
- Bad layout → stall forever (consumption ≥ production)

---

## Biological Progression

| World | Theme | New Elements | Biological Concept |
|-------|-------|--------------|-------------------|
| 1 | Energy | Mitochondria, Splitter, Merger | Cellular respiration |
| 2 | Proteins | Ribosome, Amino Acids | Protein synthesis |
| 3 | Waste | Lysosome, Waste mechanics | Cellular cleanup |
| 4 | Processing | Endoplasmic Reticulum | Protein folding pipeline |
| 5 | Packaging | Golgi Apparatus, Enzymes | Protein modification & export |
| 6 | Mastery | Vacuole (storage buffer) | Complete cell simulation |

---

## Full Resource Flow

```
INPUTS (edges)          PROCESSORS                      OUTPUTS
──────────────          ──────────                      ───────
Glucose ────┐
            ├────→ Mitochondria ──→ ATP ──→ (powers everything)
Oxygen ─────┘

Amino Acids ─────→ Ribosome ──→ Raw Proteins ──→ ER ──→ Folded Proteins ──→ Golgi ─┬→ Export Proteins (goal)
                                                                                    └→ Enzymes (boost)

Waste (from all organelles) ─────→ Lysosome (destroys) OR Exit Port

Vacuole ← stores any resource as buffer, releases on demand
```

---

## Building Costs & Rates

### Building Costs

| Object | ATP | Proteins | Size |
|--------|-----|----------|------|
| Conveyor (1 tile) | 1 | 0 | 1×1 |
| Splitter | 3 | 0 | 1×1 |
| Merger | 3 | 0 | 1×1 |
| Mitochondria | 15 | 3 | 2×2 |
| Ribosome | 20 | 5 | 1×2 |
| Lysosome | 10 | 2 | 1×1 |
| ER | 25 | 8 | 2×3 |
| Golgi | 30 | 10 | 2×2 |
| Vacuole | 20 | 5 | 2×2 |

### Maintenance Costs (ATP/sec, always running)

| Object | ATP/sec |
|--------|---------|
| Base cell | 2 |
| Mitochondria | 1 |
| Ribosome | 1 |
| Lysosome | 0.5 |
| ER | 1.5 |
| Golgi | 2 |
| Vacuole | 0 |
| Conveyors | 0 |

### Production Rates (when supplied)

| Organelle | Input | Output |
|-----------|-------|--------|
| Mitochondria | 1 Glucose + 1 O₂ | 5 ATP/sec |
| Ribosome | 1 Amino Acid + 2 ATP | 1 Raw Protein/sec |
| ER | 1 Raw Protein + 1 ATP | 1 Folded Protein/sec |
| Golgi (export) | 1 Folded Protein + 2 ATP | 1 Export Protein/sec |
| Golgi (enzyme) | 3 Folded Proteins + 5 ATP | 1 Enzyme |
| Lysosome | 5 Waste + 1 ATP | Nothing (cleanup) |

### Waste Generation

| Organelle | Waste/sec |
|-----------|-----------|
| Mitochondria | 1 |
| Ribosome | 0.5 |
| ER | 0.5 |
| Golgi | 1 |

**Waste cap:** 100 units. Exceeding = all organelles stop working.

---

## Event Reference

| Event | Effect | Typical Duration |
|-------|--------|------------------|
| Exercise | Base maintenance +3 ATP/sec | 45-60 sec |
| Meal | Glucose & Amino Acid input 2× | 45-60 sec |
| Fasting | All inputs halved | 60-90 sec |
| Complete Fast | All inputs 0% | 45-60 sec |
| Toxin Exposure | Waste generation 2× | 30-45 sec |
| Low Oxygen | O₂ input halved | 30-45 sec |
| Growth Signal | Ribosome output 2× | 45-60 sec |
| Heat Stress | ER efficiency halved, Waste 2× | 45-60 sec |
| Hormone Signal | Export Proteins count 2× | 60-90 sec |
| Mega Meal | All inputs 3× | 45 sec |

---

# WORLD 1: ENERGY FOUNDATION

**Available:** Conveyor, Mitochondria, Splitter, Merger  
**Resources:** Glucose, Oxygen → ATP  
**Theme:** Learn basic building and routing

---

## Level 1-1: "First Connection"

| Aspect | Detail |
|--------|--------|
| **Grid** | 6×6 |
| **Can Build** | Conveyors only |
| **Initial Setup** | 1 Mitochondria (fixed, center), Glucose port (left), O₂ port (top), 0 ATP |
| **Events** | None |
| **Goal** | Accumulate 50 ATP |
| **Optimal** | 0:40 |
| **Teaches** | Basic conveyor routing - connect inputs to organelle |

---

## Level 1-2: "Splitting the Flow"

| Aspect | Detail |
|--------|--------|
| **Grid** | 6×6 |
| **Can Build** | Conveyors, Splitters |
| **Initial Setup** | 2 Mitochondria (fixed, separated), 1 Glucose port, 1 O₂ port, 10 ATP |
| **Events** | None |
| **Goal** | Accumulate 100 ATP |
| **Optimal** | 0:50 |
| **Teaches** | Splitters divide flow to feed multiple organelles from one source |

---

## Level 1-3: "Building Your Powerhouse"

| Aspect | Detail |
|--------|--------|
| **Grid** | 8×8 |
| **Can Build** | Conveyors, Splitters, Mergers, Mitochondria |
| **Initial Setup** | Empty grid, 2 Glucose ports, 2 O₂ ports, 30 ATP start |
| **Events** | None |
| **Goal** | Accumulate 200 ATP |
| **Optimal** | 1:30 |
| **Teaches** | Place mitochondria near inputs to save conveyor costs; mergers combine flows |

---

## Level 1-4: "Adapting to Change"

| Aspect | Detail |
|--------|--------|
| **Grid** | 8×8 |
| **Can Build** | Conveyors, Splitters, Mergers, Mitochondria |
| **Initial Setup** | 35 ATP, 2 Glucose ports, 2 O₂ ports |
| **Events** | **"Exercise"** at 1:00 (+3 maintenance, 45 sec), **"Meal"** at 2:00 (inputs 2×, 45 sec) |
| **Goal** | Accumulate 300 ATP |
| **Optimal** | 2:00 |
| **Teaches** | Events change conditions; build buffer before drain, expand during abundance |

---

# WORLD 2: PROTEIN SYNTHESIS

**New:** Ribosome, Amino Acids → Raw Proteins  
**Change:** Proteins now required for building organelles  
**Theme:** Managing dual resource economy

---

## Level 2-1: "The Protein Factory"

| Aspect | Detail |
|--------|--------|
| **Grid** | 10×10 |
| **Can Build** | All World 1 + Ribosome |
| **Initial Setup** | 1 Mitochondria (connected, working), Amino Acid port, 50 ATP, 8 Proteins |
| **Events** | None |
| **Goal** | Produce 25 Proteins |
| **Optimal** | 1:40 |
| **Teaches** | Ribosomes need ATP + Amino Acids; energy-first strategy essential |

---

## Level 2-2: "Feast and Famine"

| Aspect | Detail |
|--------|--------|
| **Grid** | 10×10 |
| **Can Build** | All World 1-2 |
| **Initial Setup** | 60 ATP, 10 Proteins |
| **Events** | **"Meal"** at 0:30 (all inputs 2×, 60 sec), **"Fasting"** at 2:00 (all inputs halved, 60 sec) |
| **Goal** | Produce 50 Proteins |
| **Optimal** | 2:40 |
| **Teaches** | Capitalize on abundance, conserve during shortage; don't overbuild maintenance |

---

## Level 2-3: "Muscle Building"

| Aspect | Detail |
|--------|--------|
| **Grid** | 10×10 |
| **Can Build** | All World 1-2 |
| **Initial Setup** | 50 ATP, 10 Proteins |
| **Events** | **"Exercise"** at 0:30 (+3 maintenance, 60 sec), **"Growth Signal"** at 1:30 (Ribosome 2×, 45 sec) |
| **Goal** | Produce 70 Proteins, never drop below 5 ATP |
| **Optimal** | 3:00 |
| **Teaches** | Survive the drain, then capitalize on boost; timing expansion matters |

---

# WORLD 3: WASTE MANAGEMENT

**New:** Lysosome, Waste Exit Port (fixed), Waste mechanics  
**Change:** All organelles generate waste passively  
**Theme:** Third resource to manage, consequences of neglect

---

## Level 3-1: "Cleanup Duty"

| Aspect | Detail |
|--------|--------|
| **Grid** | 10×10 |
| **Can Build** | All World 1-2 + Lysosome |
| **Initial Setup** | 1 Mito + 1 Ribo (working), Waste Exit Port (right edge), 60 ATP, 10 Proteins |
| **Events** | None |
| **Goal** | Produce 30 Proteins, Waste never exceeds 80 |
| **Optimal** | 2:00 |
| **Teaches** | Waste builds up; route to exit port. Lysosome is optional but faster. |

---

## Level 3-2: "Toxic Environment"

| Aspect | Detail |
|--------|--------|
| **Grid** | 10×10 |
| **Can Build** | All World 1-3 |
| **Initial Setup** | 70 ATP, 12 Proteins |
| **Events** | **"Toxin"** at 0:45 (Waste 2×, 45 sec), **"Toxin"** at 2:00 (Waste 2×, 45 sec) |
| **Goal** | Produce 45 Proteins, Waste never exceeds 100 |
| **Optimal** | 2:45 |
| **Teaches** | Lysosome essential during toxin bursts; plan waste routing early |

---

## Level 3-3: "No Exit"

| Aspect | Detail |
|--------|--------|
| **Grid** | 12×12 |
| **Can Build** | All World 1-3 |
| **Initial Setup** | 80 ATP, 15 Proteins, **NO Waste Exit Port** |
| **Events** | **"Exercise"** at 1:30 (+3 maintenance, 60 sec) |
| **Goal** | Produce 60 Proteins |
| **Optimal** | 3:30 |
| **Teaches** | Must use Lysosomes; they cost ATP but are necessary without exit |

---

# WORLD 4: PROTEIN PROCESSING

**New:** Endoplasmic Reticulum (ER) — 2×3 size  
**Change:** Ribosome produces "Raw Proteins" → ER converts to "Folded Proteins"  
**Only Folded Proteins count for goals and building**  
**Theme:** Pipeline bottlenecks and vulnerability

---

## Level 4-1: "Quality Control"

| Aspect | Detail |
|--------|--------|
| **Grid** | 12×12 |
| **Can Build** | All World 1-3 + ER |
| **Initial Setup** | 1 Mito, 1 Ribo (connected), 70 ATP, 15 Folded Proteins |
| **Events** | None |
| **Goal** | Produce 35 Folded Proteins |
| **Optimal** | 2:30 |
| **Teaches** | Raw Proteins useless without ER; pipeline concept, ER placement matters |

---

## Level 4-2: "Stress Test"

| Aspect | Detail |
|--------|--------|
| **Grid** | 12×12 |
| **Can Build** | All World 1-4 |
| **Initial Setup** | 90 ATP, 18 Folded Proteins |
| **Events** | **"Growth Signal"** at 1:00 (Ribo 2×, 45 sec), **"Heat Stress"** at 2:00 (ER halved + Waste 2×, 45 sec) |
| **Goal** | Produce 55 Folded Proteins, Waste < 100 |
| **Optimal** | 3:15 |
| **Teaches** | Bottleneck shifts during events; Growth Signal overwhelms single ER; Heat Stress punishes single ER reliance |

---

## Level 4-3: "Assembly Line"

| Aspect | Detail |
|--------|--------|
| **Grid** | 14×14 |
| **Can Build** | All World 1-4 |
| **Initial Setup** | 100 ATP, 22 Folded Proteins |
| **Events** | **"Meal"** at 0:30, **"Exercise"** at 1:30, **"Growth Signal"** at 2:30 |
| **Goal** | Produce 90 Folded Proteins |
| **Optimal** | 4:00 |
| **Teaches** | Complex event sequence; timing expansion to match opportunities |

---

# WORLD 5: PACKAGING & EXPORT

**New:** Golgi Apparatus — 2×2 size  
**Golgi modes:**
- Export: 1 Folded + 2 ATP → 1 Export Protein (goal currency)
- Enzyme: 3 Folded + 5 ATP → 1 Enzyme (permanent +50% boost to one organelle)

**Theme:** Strategic choice between immediate progress and long-term investment

---

## Level 5-1: "Shipping Department"

| Aspect | Detail |
|--------|--------|
| **Grid** | 14×14 |
| **Can Build** | All World 1-4 + Golgi |
| **Initial Setup** | Full pipeline (1 Mito, 1 Ribo, 1 ER connected), 90 ATP, 25 Folded Proteins |
| **Events** | None |
| **Goal** | Produce 30 Export Proteins |
| **Optimal** | 2:30 |
| **Teaches** | Golgi is final pipeline step; full chain needed |

---

## Level 5-2: "Investment Decision"

| Aspect | Detail |
|--------|--------|
| **Grid** | 14×14 |
| **Can Build** | All World 1-5 |
| **Initial Setup** | 110 ATP, 30 Folded Proteins |
| **Events** | None |
| **Goal** | Produce 60 Export Proteins |
| **Optimal** | Without enzymes: 3:45 / With enzyme strategy: 3:00 |
| **Teaches** | Enzymes cost upfront but accelerate late game; investment vs. immediate progress |

---

## Level 5-3: "Full Cell Simulation"

| Aspect | Detail |
|--------|--------|
| **Grid** | 16×16 |
| **Can Build** | All World 1-5 |
| **Initial Setup** | 130 ATP, 35 Folded Proteins |
| **Events** | **"Meal"** at 0:30, **"Exercise"** at 1:30, **"Toxin"** at 2:30, **"Hormone Signal"** at 3:00 (Exports count 2×, 60 sec) |
| **Goal** | Produce 100 Export Proteins, Waste < 100 |
| **Optimal** | 5:00 |
| **Teaches** | Managing full complexity; timing Golgi capacity for hormone window |

---

# WORLD 6: MASTERY

**New:** Vacuole — 2×2, stores up to 50 of any single resource, toggle input/output mode  
**Theme:** Strategic buffering, complete mastery

---

## Level 6-1: "Strategic Reserves"

| Aspect | Detail |
|--------|--------|
| **Grid** | 16×16 |
| **Can Build** | All World 1-5 + Vacuole |
| **Initial Setup** | 110 ATP, 28 Folded Proteins |
| **Events** | **"Complete Fast"** at 1:30 (all inputs 0% for 60 sec) |
| **Goal** | Produce 70 Export Proteins |
| **Optimal** | 4:00 |
| **Teaches** | Store resources before shutdown; vacuole enables survival |

---

## Level 6-2: "Boom and Bust"

| Aspect | Detail |
|--------|--------|
| **Grid** | 16×16 |
| **Can Build** | All |
| **Initial Setup** | 90 ATP, 25 Folded Proteins |
| **Events** | **"Mega Meal"** at 0:30 (all inputs 3×, 45 sec), **"Complete Fast"** at 2:00 (all inputs 0%, 90 sec) |
| **Goal** | Produce 90 Export Proteins |
| **Optimal** | 4:30 |
| **Teaches** | Aggressive storage during mega meal enables survival through long fast |

---

## Level 6-3: "The Perfect Cell"

| Aspect | Detail |
|--------|--------|
| **Grid** | 16×16 |
| **Can Build** | All |
| **Initial Setup** | 150 ATP, 45 Folded Proteins |
| **Events** | **"Exercise"** at 0:45, **"Toxin"** at 1:30, **"Fasting"** at 2:15, **"Growth Signal"** at 3:00, **"Hormone Signal"** at 3:30 |
| **Goal** | Produce 120 Export Proteins |
| **Optimal** | 5:30 |
| **Teaches** | Full mastery; plan around all event types |

---

## Level 6-4: "Speed Run"

| Aspect | Detail |
|--------|--------|
| **Grid** | 14×14 (smaller = tighter optimization) |
| **Can Build** | All |
| **Initial Setup** | 200 ATP, 60 Folded Proteins |
| **Events** | **"Hormone Signal"** entire level (Exports count 2×) |
| **Goal** | Produce 150 Export Proteins |
| **Optimal** | 4:00 |
| **Teaches** | Pure optimization challenge; maximize throughput in limited space |

---

## Level 6-5: "Endless Mode"

| Aspect | Detail |
|--------|--------|
| **Grid** | 18×18 |
| **Can Build** | All |
| **Initial Setup** | 120 ATP, 35 Folded Proteins |
| **Events** | Random events every 45-90 sec, increasing frequency over time |
| **Goal** | Survive as long as possible; Score = total Export Proteins |
| **Optimal** | N/A (leaderboard) |
| **Teaches** | Ultimate challenge; adapt to randomness |

---

# Summary

| World | Levels | New Buildings | Grid Progression | Key Learning |
|-------|--------|---------------|------------------|--------------|
| 1 | 4 | Mitochondria, Splitter, Merger | 6×6 → 8×8 | Basic building & routing |
| 2 | 3 | Ribosome | 10×10 | Dual economy management |
| 3 | 3 | Lysosome | 10×10 → 12×12 | Waste as third constraint |
| 4 | 3 | ER | 12×12 → 14×14 | Pipeline bottlenecks |
| 5 | 3 | Golgi, Enzymes | 14×14 → 16×16 | Investment vs. progress |
| 6 | 5 | Vacuole | 16×16 → 18×18 | Buffering & mastery |

**Total: 21 levels**

---

# What Makes Good vs Bad Play

## Good Player
1. Places organelles **close to input ports** → short conveyors, less ATP wasted on building
2. Waits for stable ATP before adding maintenance-heavy buildings
3. Plans conveyor paths that can be extended (leaves space)
4. Builds production capacity **before** events that increase demand
5. Uses enzymes early when goal requires high total output
6. Stores resources in vacuole when abundance event is announced

## Bad Player
1. Places organelles randomly → long conveyors everywhere
2. Builds everything immediately → maintenance drain before income stable
3. Creates spaghetti conveyors that can't be extended
4. Reacts to events instead of preparing for them
5. Ignores waste until cap reached and everything stops
6. Never uses enzymes (misses optimization) or uses them too late
