import {
  TemplatePackSchema,
  WrapProjectSchema,
  type TemplatePack,
  type WrapProject,
} from '../schema/wrap.schema';

export function exportProjectToTemplatePack(project: WrapProject): TemplatePack {
  return {
    format: 'onewrap-pack',
    version: 1,
    name: project.title.slice(0, 80),
    themeId: project.themeId,
    ...(project.customTheme ? { customTheme: project.customTheme } : {}),
    ...(project.brandKit ? { brandKit: project.brandKit } : {}),
    ...(project.soundPreset ? { soundPreset: project.soundPreset } : {}),
    slides: project.slides,
  };
}

export function createTemplatePackBlob(project: WrapProject): Blob {
  const pack = exportProjectToTemplatePack(project);
  return new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
}

export function parseTemplatePackToProject(raw: unknown): WrapProject | null {
  const parsed = TemplatePackSchema.safeParse(raw);
  if (!parsed.success) return null;

  const pack = parsed.data;
  return WrapProjectSchema.parse({
    id: `pack-${Date.now()}`,
    title: pack.name,
    themeId: pack.themeId,
    ...(pack.customTheme ? { customTheme: pack.customTheme } : {}),
    ...(pack.brandKit ? { brandKit: pack.brandKit } : {}),
    ...(pack.soundPreset ? { soundPreset: pack.soundPreset } : {}),
    slides: pack.slides,
  });
}
