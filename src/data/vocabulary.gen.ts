// Generated from vocabulary.yaml by `pnpm gen:vocab`. Edit the YAML, then run it.
import { z } from "zod";

export const stageIds = ["collect","describe-and-link","model-and-assess","analyse-at-scale","publish-and-reuse","infrastructure"] as const;
export const Stage = z.enum(stageIds);
export type Stage = (typeof stageIds)[number];

export const kindIds = ["platform","tool","performance","check-or-standard","resource"] as const;
export const Kind = z.enum(kindIds);
export type Kind = (typeof kindIds)[number];

export const relationIds = ["builds_on","reads","checked_against","benchmarks","tooling","contributed_to"] as const;
export const Relation = z.enum(relationIds);
export type Relation = (typeof relationIds)[number];
