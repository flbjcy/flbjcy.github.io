# Learning to draw subway maps

Jia Hao Liang · November 30, 2026 · Research notebook

![Boston geography and the structured model output](assets/boston.svg)

Boston. Geographic input and the latest saved spacing output at 42,032 updates; Boston is excluded from training.

<!-- The header and opening figure live in template.html. This file contains editable article prose. -->

## Introduction

![Harry Beck’s 1933 London Underground map](assets/harry-beck-1933.jpg)

London Underground, 1933. Harry Beck’s diagram makes the trade visible. Image © Transport for London, via the [London Transport Museum](https://shop.ltmuseum.co.uk/products/harry-beck-underground-map-1933).

A subway map makes a deliberate trade. It gives up geographic accuracy to make a journey easier to understand. A winding track becomes a straight line. Stations in a crowded city center move apart, while long stretches into the suburbs shrink. The connections stay the same, but the drawing changes almost everywhere.

The Boston T map was the starting point for this project. Comparing its schematic with the actual network raises a question I wanted to explore with deep learning. Can a model learn how to make these simplifications for a network it has never seen?

The task is to redraw an existing system. Every station, connection and route must survive. Within those constraints, the model can move stations and introduce bends between them. I care about long straight sections, useful spacing, clear transfers and a recognizable overall geography. Matching one designer’s coordinates is only a possible means of learning those habits.

This post follows the experiments that led to the current model, a conditional graph diffusion model with a structured geometric decoder. Boston above is from the latest saved spacing checkpoint. The results are encouraging, but uneven. This post records the November 30 results, including what improved and what still fails.

## What makes the problem difficult

The network and its drawing are different objects. The network tells us which stations connect and which routes share tracks. The drawing decides where those stations go and how each connection travels across the page. Keeping the first object fixed prevents the model from “improving” a map by deleting a difficult connection.

The visual objectives still conflict. Straightening one route can push it into another. Spreading stations apart can make the whole map grow without improving its proportions. Snapping every short segment to a multiple of 45 degrees can create a staircase. A line can satisfy the angle constraint perfectly and still be exhausting to follow.

Human examples help because they contain compromises that are hard to capture in a few equations. But a squared coordinate error treats one human layout as the answer. An alternative design may be equally readable and receive a large penalty simply because a junction sits somewhere else. Conversely, a model can reproduce familiar maps closely without learning to organize unfamiliar networks.

These trade-offs are established problems in metro-map drawing. [KIT’s work on schematic maps](https://i11www.iti.kit.edu/en/projects/geovis/metro) provides a useful reference for geometric objectives. Learned graph drawing, including [DeepGD](https://arxiv.org/abs/2106.15347), explores how several aesthetic criteria can train a neural model. Here I want to combine explicit design constraints with a prior learned from human maps.

## Experiments

### Start with the drawings

The opening Boston example comes from the spacing model at 42,032 updates. It retains all 124 input stations and 125 connections, with two measured crossing pairs in this sample. Below are London, Hong Kong, New York and Nanjing from that same frozen checkpoint. These networks expose different difficulties, from long suburban branches to dense interchanges. Straight sections alone do not settle how the whole map should fit together.

![London geographic network and generated map](assets/london.svg)

London from the frozen spacing checkpoint. See the web article for Hong Kong, New York and Nanjing.

The [full map gallery](gallery/) contains **332 network snapshots, including tramways**, each with four generated drawings. Select a city to see all four alongside its geographic input, or search by English or local name. The collection includes difficult results as well as successful ones.

The larger networks remain difficult. On these samples, the audit counts 81 introduced crossing pairs in London and 210 in New York. Transfer links are included in those counts, so they need interpretation, but the drawings still expose substantial layout failures.

These examples have different relationships to training. Hong Kong contributes geographic training data, and Nanjing contributes a local human-layout example. London and New York are additional inference inputs. This selection is an inspection of model behavior, not a controlled generalization benchmark. The figures use saved model coordinates and paths, with no manual straightening. Both panels in each pair share a scale and orientation. Station labels are omitted to make the geometry visible; automated label placement is still unfinished.

There is an essential baseline. The geometric decoder already knows how to construct horizontal, vertical and diagonal paths before the network has learned anything. A clean-looking output therefore mixes learned decisions with rules that I supplied. The untrained Boston drawing below makes that contribution visible.

![Boston geography and the untrained structured decoder](assets/boston-initial.svg)
The same decoder before training. Its allowed directions are built in. Training must improve how it arranges route sections, rather than receive credit for the existence of straight segments.

The strongest saved control checkpoint is at **41,000 updates**. On the same seven development networks and two fixed sampling seeds, it reduces measured crossings from 42 at 17,000 updates to 30, and very close station pairs from 16 to 5. Its base geometry cost falls from 0.578 to 0.499. It also passes the combined checkpoint-selection rule, which checks per-network regressions before average scores.

| Model | Updates | Base cost ↓ | Crossings ↓ | Close pairs ↓ |
| --- | --- | --- | --- | --- |
| Control | 17,000 | 0.578 | 42 | 16 |
| Control | 41,000 | 0.499 | 30 | 5 |
| Control | 42,000 | 0.551 | 50 | 10 |
| Spacing | 17,000 | 0.551 | 40 | 22 |
| Spacing | 41,000 | 0.569 | 42 | 9 |
| Spacing | 42,000 | 0.586 | 50 | 16 |

The next evaluation, at 42,000 updates, returns to 50 crossings. More training did not produce a steady improvement, so the earlier control comparison uses the saved 41,000-update checkpoint rather than the latest weights. Control selection used the development networks, before generating the gallery; it did not use Boston or the other reserved cities. The opening figures and the first drawing in each gallery grid show the spacing model at 42,032 updates. That presentation choice does not establish that spacing wins across every network or metric.

The control saved 42,853 updates and the spacing run saved 42,032. Both stopped cleanly before their six-hour allocations ended, but their continuation jobs were held by a cluster environment-loading error. These are the results available for this release, not completed 50,000-update runs. The earlier geometry-only experiment stopped at 34,273 updates and remains a historical comparison.

The geometry cost combines several design penalties, so its absolute value has no universal meaning. Crossings are summed over the 14 sampled drawings and include tracks that already cross in the input. Close-pair counts identify stations that fall below the audit’s separation threshold. Lower scores help compare matched outputs, but do not by themselves establish that a map is ready to use.

### A later optimizer comparison

A later experiment added stronger penalties for changes in relative geographic order, overlapping routes and uneven station spacing. I completed two 30,000-update runs with these objectives, one with AdamW and one with OPAL using Claude Opus. Their final outputs are now included for every network in the [gallery](gallery/#city=boston). I examined Boston, Beijing, Wuxi, Xi’an and Macau in detail. Both use the same inputs and sampling setup. OPAL did not consistently improve the drawings. Boston’s Green Line still overlaps, and Wuxi’s northern branch remains too long. Earlier checkpoints also scored better on development networks, so finishing training did not make the last checkpoint the best. These results point back to the drawing constraints and decoder; an optimizer change alone did not resolve them.

### The final straight-line experiment

The last run completed 30,000 updates. It restricted where turns could occur, fitted longer straight sections and added junction-order checks. Rounded corners were allowed only when the drawing passed strict clearance checks. Its final output appears as Strict AdamW in the gallery. View all compares it with Spacing, AdamW and OPAL; the buttons also show each method separately.

The stricter design did not improve the development set overall. Across seven networks and two seeds, measured crossings rose from 38 before training to 58 at the end, and only four of fourteen drawings passed the full readability gate. No rounded corners were accepted in that final development evaluation. The model could satisfy the basic connection and angle checks while still arranging branches poorly. This is the next problem to solve in the decoder.

### Architecture

The new model starts from fresh weights. It has about 16.3 million parameters, with a graph Transformer that conditions on the network and denoises a proposed layout. The design follows the general diffusion framework of [DDPM](https://arxiv.org/abs/2006.11239), using 24 [DDIM](https://arxiv.org/abs/2010.02502) steps for generation. Its output is vector geometry rather than a raster image. [HouseDiffusion](https://arxiv.org/abs/2211.13287) is a useful related example of diffusion applied to structured vector layouts.

![The model architecture](assets/architecture.svg)

The encoder reads geography, connectivity and route relationships. It does not receive a learned embedding identifying the city or station. The denoiser proposes positions, and additional graph layers predict structural choices, including turn anchors and spacing weights. The decoder then turns these predictions into actual route paths.

The decoder works with shared route sections. Between junctions and changes in route membership, the model works with chains of connected stations. It can choose intermediate turn anchors, then connect consecutive anchors with a straight section or an axis-and-diagonal path. Stations are placed in order along that path using positive gap weights bounded between 0.8 and 1.2. Routes sharing a physical edge use the same geometry.

![An illustrative structured route section](assets/decoder.svg)

The web draft includes a controlled animation of this diagram. It is an explanatory example, not a recorded diffusion trajectory.

The animation is an explanatory example, not a recorded diffusion trajectory. It shows why predicting a route’s structure is different from moving each station independently. The decoder restricts the possible drawings, while the network still has to choose useful anchors, corners and proportions.

This construction preserves station identities, connections and shared endpoints. It also enforces the allowed path directions. It does not guarantee that unrelated paths will avoid each other, or that a chain with many anchors will be simple. Those remaining problems still need training objectives and evaluation.

### Two ways to learn a map

Every optimizer update contains two kinds of work. One teaches the model from a human drawing. The other asks it to redesign a complete geographic network and evaluates the resulting geometry. Neither objective disappears partway through training.

Human examples teach a design prior. Geographic-network rollouts supply design losses. Both objectives update the same model.

On the human side, the model learns to recover a reviewed layout from noise, with additional supervision for turns and corner choices. It still learns coordinates. The distinction from pure imitation is that coordinate recovery is one source of supervision, while generated whole-network layouts must also satisfy geometric objectives. For historical drawings without a verified geographic match, I use synthetic deformations as conditioning and keep them explicitly unpaired.

On the geographic side, the model samples a layout and passes it through the structured decoder. The loss penalizes unnecessary turns and reversals, detours, poor station spacing, station-to-path collisions and inadequate separation. It also discourages excessive distortion and collapsed loops. Path-clearance, drawn-turn and spacing terms inspect the rendered paths, including corners between stations. Some inherited collision terms still use station-to-station chords. That mismatch became an important limitation in the later analysis. A fixed output scale prevents unlimited expansion from becoming a solution.

The geometric objective ramps up over the first 5,000 updates. Human examples remain active throughout training. Training uses AdamW, a learning rate of 0.0001, gradient clipping and an exponential moving average of the weights. To keep the full-network objective tractable, gradients pass through the final four steps of the 24-step rollout. There is no adversarial discriminator or reinforcement-learning loop in this version.

### Later runs and the spacing problem

The first structured run stopped during its 4,000-update evaluation. A very short path segment triggered an angle check because of floating-point error. I repaired the geometric calculation and a separate conditioning-dropout bug, then started a fresh control run. A second run adds map-wide station-spacing penalties. Both retain the human examples and the structured decoder.

The new spacing objective measures distance along each drawn path, including its bends. It discourages gaps shorter than 0.65 or longer than 1.6 times the network median and gives each corridor a length budget based on its number of station intervals. Those are soft penalties, not a guarantee of equal spacing.

The added objective does not establish a consistent improvement over the control. At 41,000 updates, spacing has 42 measured crossings and 9 close station pairs, compared with 30 and 5 for the control. At 42,000 updates both have 50 crossings, while spacing has 16 close pairs against the control’s 10. The table above compares their common base cost, excluding the extra spacing penalties.

I also froze the latest available checkpoint at 42,032 updates and generated Boston, Beijing, Wuxi, Macau and Xi’an with one fixed seed. None of these networks is used for training, and generating the figures does not update the weights. They have been inspected during earlier development, so I do not treat them as an untouched final test.

![Wuxi geographic input and spacing-model output at 42,032 updates](assets/reserved-wuxi.svg)
Wuxi at 42,032 updates. All 89 input stations and 92 connections are retained, with no measured crossings. Spacing is still imperfect—the longest station interval is about 2.17 times the network median, and one station pair falls below the separation threshold.

The full five-city outputs are available for [Beijing](assets/reserved-beijing.svg), [Boston](assets/reserved-boston.svg), [Wuxi](assets/reserved-wuxi.svg), [Macau](assets/reserved-macau.svg) and [Xi’an](assets/reserved-xian.svg). Every input station and connection survives. In this spacing snapshot, Beijing has 14 measured crossing pairs and Boston has 2; Wuxi, Macau and Xi’an have none. Close station pairs and uneven intervals remain. The spacing checkpoint is the latest available one, not a development-selected winner. These figures are a record of what the model currently does, not finished passenger maps.

### What the earlier attempts taught me

**Free station coordinates gave the model too much freedom.** The first diffusion pilot could move every station, but did not reliably coordinate those movements along a route. After 4,000 updates, the early model still produced a tangled Shenzhen layout. More steps might have helped, but this failure made it clear that preserving the edge list does not preserve a readable embedding.

![Shenzhen geography and the tangled early diffusion output](assets/pilot.svg)
An early failure on Shenzhen. The stations and connections remain, but their arrangement makes the network difficult to read.

**Imitation made familiar maps look convincing.** A later 50,000-update run produced strong results on training cities such as Shenzhen. Its behavior on reserved cities was mixed. For one Beijing evaluation, measured crossings increased from 10 in the geographic input to 18 in the generated layout. That gap is consistent with overfitting, although it does not isolate memorization from differences in network size, structure or source data. It was enough to stop treating a good training-city picture as evidence of generalization.

**Removing human supervision did not solve the problem.** I then trained a fresh model using geometric objectives on geographic networks. It often spread stations apart while retaining much of the input’s shape. That can improve clearance without making a convincing schematic. The lesson was that a better numerical score can reflect an easier way to satisfy the loss, rather than the design behavior I intended.

![Boston geography and an earlier geometry-only model](assets/geometry-only.svg)
Boston from the geometry-only model at 34,273 updates. Much of the geographic shape remains. Both panels share a viewport, so the expansion is visible.

**Rounded corners arrived before the global layout was ready.** Another version could render rounded local turns, but it still made too many turns. A smooth corner cannot rescue a route that wanders unnecessarily. I removed rounding from the current model and made long, coherent sections the priority.

![Boston geography and the earlier rounded-path model](assets/rounded.svg)
Boston from the earlier rounded-path model at 13,123 updates. The actual exported curves are shown. Local smoothness did not produce a simple route at the scale of the whole map.

These examples come from different experiments, with different objectives and data. They explain the design decisions that followed; they are not a controlled ranking of architectures.

### What is in the training set

The reviewed human set contains **78 examples from 43 city groups**. Of those examples, 35 cover an entire source network and 43 are separately checked local subgraphs. A whole source network may be a particular rail system or historical snapshot, rather than every current line in its city. Multiple sources and crops increase the number of examples without increasing the number of independent cities.

The human layouts come from reconciled Amap and Baidu records and aMetro/pMetro-derived drawings. The set extends beyond China, with examples from cities including Lisbon, Bilbao, Liverpool, Sapporo and Guadalajara. A separate geographic set contains **103 records in 102 network groups** for learning to redesign whole input networks. These are not 102 paired human maps.

I check station identities, connections, transfers and path endpoints before considering visual quality. The visual checks cover direction alignment, spacing, unnecessary turns, overlaps and collisions. Failed whole layouts are excluded from whole-map supervision. A local example must pass its own checks and retain every connection inside its boundary. A model trained on a cropped section should not learn that inconvenient internal edges can simply disappear.

Sampling balances city groups within the whole-map and local-example categories, with a 60/40 split between those categories. All versions and crops of a city stay together. Boston, Beijing, Wuxi, Macau and Xi’an remain excluded from training. Because I have already inspected outputs on those five cities during earlier experiments, a final claim of generalization will need an additional, untouched evaluation set.

## What I would do next

The current direction gives each part of the system a specific job. Human drawings supply examples of useful design choices. Geometric costs express what should remain desirable across cities. The structured decoder makes some constraints unavoidable. The selected control improves on the earlier development results, but the checkpoint-to-checkpoint swings and spacing results show that the training recipe is not yet stable.

The first change should be to align training costs with the final drawing. In Paris, a lower loss coincided with more crossings. I also found that hard turn-anchor selection blocks geometry feedback about whether adding an anchor helps. Corner choices can switch abruptly as their scores cross a threshold. These observations point to inconsistent geometric supervision and unstable routing choices; they do not establish that ordinary overfitting is the sole cause. Those fixes are not part of the checkpoints shown here.

The next evaluation should separate these contributions under matched conditions. I want to compare the untrained decoder, human supervision alone, geometry alone and their combination, using the same networks and sampling settings. The key question is whether training improves organization beyond what the decoder already does, and whether that improvement survives on new networks.

Rounded corners can return after the route structure is stable. I would add them as a finishing operation, joining each arc tangentially to its neighboring straight sections, rather than asking curves to fix a poor arrangement. Label placement, the ordering of parallel route strokes and difficult transfer hubs also need attention before these drawings become usable passenger maps.

The [gallery’s coverage map](gallery/) makes the available geographic inputs visible. Each located network opens its generated drawing, with its relationship to training attached. A convincing subway-map designer should be judged by that breadth and by the clarity of unfamiliar maps, not only by its best-looking example.

The [GitHub repository](https://github.com/flbjcy/subway-map-designer) contains the model code, experiment configurations and [dataset catalog](https://github.com/flbjcy/subway-map-designer/blob/main/data/README.md), including source links and the open-data subset.

## References

- Bai, Liang, Teoh and Sitzmann. [Reactive Optimizers (OPAL)](https://arxiv.org/abs/2610.33826), 2026. [Project page](https://xingjianbai.com/reactive-optimizers/).
- Ho, Jain and Abbeel. [Denoising Diffusion Probabilistic Models](https://arxiv.org/abs/2006.11239), 2020.
- Song, Meng and Ermon. [Denoising Diffusion Implicit Models](https://arxiv.org/abs/2010.02502), 2021.
- Wang, Yen, Hu and Shen. [DeepGD — A Deep Learning Framework for Graph Drawing Using GNN](https://arxiv.org/abs/2106.15347), 2021.
- Shabani, Hosseini and Furukawa. [HouseDiffusion — Vector Floorplan Generation via a Diffusion Model with Discrete and Continuous Denoising](https://arxiv.org/abs/2211.13287), 2023.
- Karlsruhe Institute of Technology. [Schematic metro maps and graph drawing](https://i11www.iti.kit.edu/en/projects/geovis/metro).
- Data sources and collections include [Amap Subway](https://map.amap.com/subway/index.html), [Baidu Maps](https://map.baidu.com/), [aMetro](https://github.com/RomanGolovanov/ametro), [pMetro](https://github.com/pmetro/pmetro.github.io) and [OpenMetroMaps](https://github.com/OpenMetroMaps/OpenMetroMaps). Boston, London, New York and Nanjing figures use Organic Maps/OpenStreetMap source networks. Hong Kong and Shenzhen use Amap snapshots. Geographic data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under ODbL. These are project data snapshots, not statements of current service coverage.

<!-- Updated November 30, 2026. Figures include the spacing model at 42,032 updates; no run is presented as a completed 50,000-update experiment. -->

