import {
  siAngular,
  siCplusplus,
  siDart,
  siDjango,
  siDocker,
  siDotnet,
  siExpress,
  siFastapi,
  siFigma,
  siFlutter,
  siGit,
  siGithubactions,
  siGo,
  siHtml5,
  siJavascript,
  siKotlin,
  siLaravel,
  siLinux,
  siMarkdown,
  siMongodb,
  siNextdotjs,
  siNodedotjs,
  siOpenjdk,
  siPandas,
  siPhp,
  siPostgresql,
  siPython,
  siReact,
  siScikitlearn,
  siSpringboot,
  siSwift,
  siTailwindcss,
  siTypescript,
  siVuedotjs,
  type SimpleIcon,
} from 'simple-icons'
import { Binary, BriefcaseBusiness, Cloud, Code2, Database, PenTool, Sparkles, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

// Official brand marks from Simple Icons (CC0). Skills that aren't a product
// (SQL, DSA, freelancing, prompt engineering…) get a plain icon instead of a
// company's logo, so nothing suggests an endorsement that isn't there.
const BRANDS: Record<string, SimpleIcon> = {
  'HTML & CSS': siHtml5,
  JavaScript: siJavascript,
  TypeScript: siTypescript,
  React: siReact,
  'React Native': siReact,
  'Next.js': siNextdotjs,
  Vue: siVuedotjs,
  Angular: siAngular,
  'Tailwind CSS': siTailwindcss,
  'Node.js': siNodedotjs,
  Express: siExpress,
  Python: siPython,
  Django: siDjango,
  FastAPI: siFastapi,
  Java: siOpenjdk,
  'Spring Boot': siSpringboot,
  PHP: siPhp,
  Laravel: siLaravel,
  Go: siGo,
  'C#': siDotnet,
  '.NET': siDotnet,
  Flutter: siFlutter,
  Dart: siDart,
  Kotlin: siKotlin,
  Swift: siSwift,
  PostgreSQL: siPostgresql,
  MongoDB: siMongodb,
  'Data Analysis': siPandas,
  'Machine Learning': siScikitlearn,
  'Git & GitHub': siGit,
  Docker: siDocker,
  Linux: siLinux,
  'CI/CD': siGithubactions,
  Figma: siFigma,
  'C++': siCplusplus,
  'Technical Writing': siMarkdown,
}

const PLAIN: Record<string, LucideIcon> = {
  SQL: Database,
  AWS: Cloud,
  DSA: Binary,
  Freelancing: BriefcaseBusiness,
  'Prompt Engineering': Sparkles,
  'UI/UX Design': PenTool,
}

/** The skill's logo at text size. Decorative: the skill name is always written next to it. */
export function SkillLogo({ name, className }: { name: string; className?: string }) {
  const brand = BRANDS[name]
  if (brand) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className={cn('size-3.5 flex-none', className)} fill={`#${brand.hex}`}>
        <path d={brand.path} />
      </svg>
    )
  }
  const Icon = PLAIN[name] ?? Code2
  return <Icon aria-hidden className={cn('size-3.5 flex-none', className)} />
}
