// Model metadata registry — descriptions, links, and context for each model.
// This populates the model detail pages with consistent info across all models.

export interface ModelMeta {
  displayName: string;
  provider: string;
  providerFull: string;
  description: string;
  modelCardUrl: string;
  providerUrl: string;
  releaseDate?: string;
  tier: 'frontier' | 'mid-tier' | 'lightweight' | 'experimental';
  highlights: string[];
}

const registry: Record<string, ModelMeta> = {
  'claude-opus-4-6': {
    displayName: 'Claude Opus 4.6',
    provider: 'anthropic',
    providerFull: 'Anthropic',
    description: 'Anthropic\'s most capable model. Opus 4.6 is designed for complex reasoning, multi-step analysis, and extended agentic coding tasks. It excels at nuanced instruction following and produces high-quality code with strong architectural judgment.',
    modelCardUrl: 'https://docs.anthropic.com/en/docs/about-claude/models',
    providerUrl: 'https://anthropic.com',
    tier: 'frontier',
    highlights: ['Extended thinking', 'Agentic coding', 'Complex reasoning', '1M context window']
  },
  'claude-sonnet-4-6': {
    displayName: 'Claude Sonnet 4.6',
    provider: 'anthropic',
    providerFull: 'Anthropic',
    description: 'Anthropic\'s balanced model offering strong performance with faster response times and lower cost than Opus. Sonnet 4.6 handles most coding tasks well and is a solid choice for day-to-day development work.',
    modelCardUrl: 'https://docs.anthropic.com/en/docs/about-claude/models',
    providerUrl: 'https://anthropic.com',
    tier: 'frontier',
    highlights: ['Fast output', 'Cost-efficient', 'Strong coding', 'Good instruction following']
  },
  'claude-haiku-4-5-20251001': {
    displayName: 'Claude Haiku 4.5',
    provider: 'anthropic',
    providerFull: 'Anthropic',
    description: 'Anthropic\'s fastest and most affordable model. Haiku 4.5 is optimized for speed and efficiency while maintaining solid coding capabilities. Best suited for simpler tasks, quick iterations, and high-volume workloads.',
    modelCardUrl: 'https://docs.anthropic.com/en/docs/about-claude/models',
    providerUrl: 'https://anthropic.com',
    tier: 'lightweight',
    highlights: ['Fastest response', 'Lowest cost', 'High throughput', 'Quick iterations']
  },
  'glm-5.1': {
    displayName: 'GLM-5.1',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Zhipu AI\'s latest flagship model. GLM-5.1 builds on the GLM series with improved reasoning, better code generation, and stronger performance on complex multi-step tasks. Competitive with frontier models from larger labs.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'frontier',
    highlights: ['Latest GLM generation', 'Strong reasoning', 'Multi-step tasks', 'Competitive pricing']
  },
  'glm-5': {
    displayName: 'GLM-5',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Zhipu AI\'s flagship model. GLM-5 delivers strong performance across coding, reasoning, and creative tasks. Known for reliable instruction following and solid code generation quality.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'frontier',
    highlights: ['Flagship model', 'Reliable output', 'Strong code quality', 'Good tool use']
  },
  'glm-5-turbo': {
    displayName: 'GLM-5 Turbo',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Speed-optimized variant of GLM-5. Turbo trades some depth for faster response times while maintaining strong coding capabilities. Good for high-throughput scenarios where speed matters.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'mid-tier',
    highlights: ['Fast responses', 'GLM-5 based', 'Cost-efficient', 'Good throughput']
  },
  'glm-4.7': {
    displayName: 'GLM-4.7',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Mid-generation GLM model bridging the 4.x and 5.x series. Offers solid performance for standard coding tasks with a good cost-to-quality ratio.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'mid-tier',
    highlights: ['Balanced performance', 'Affordable', 'Reliable', 'Good for standard tasks']
  },
  'glm-4.6': {
    displayName: 'GLM-4.6',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Earlier GLM 4.x series model. Provides baseline capabilities for simpler coding tasks. Performance trails newer GLM models on complex multi-step work.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'mid-tier',
    highlights: ['Budget option', 'Simple tasks', 'Fast', 'Low cost']
  },
  'glm-4.5': {
    displayName: 'GLM-4.5',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Capable GLM 4.x model with strong performance on standard coding benchmarks. Handles refactoring, debugging, and code generation well at an affordable price point.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'mid-tier',
    highlights: ['Strong 4.x model', 'Good value', 'Solid code gen', 'Reliable']
  },
  'glm-4.5-air': {
    displayName: 'GLM-4.5 Air',
    provider: 'zai',
    providerFull: 'Zhipu AI (Z.AI)',
    description: 'Lightweight variant of GLM-4.5 optimized for speed and cost efficiency. Best suited for simpler tasks where response time is a priority over peak quality.',
    modelCardUrl: 'https://open.bigmodel.cn/dev/howuse/model',
    providerUrl: 'https://zhipuai.cn',
    tier: 'lightweight',
    highlights: ['Ultra-fast', 'Lowest GLM cost', 'Simple tasks', 'High throughput']
  },
  'MiniMax-M2': {
    displayName: 'MiniMax M2',
    provider: 'minimax',
    providerFull: 'MiniMax',
    description: 'MiniMax\'s base M2 model. First generation of the M2 series with foundational coding capabilities. Performance varies significantly by task type.',
    modelCardUrl: 'https://platform.minimaxi.com/document/Models',
    providerUrl: 'https://minimaxi.com',
    tier: 'experimental',
    highlights: ['Base M2', 'Variable performance', 'Competitive on some tasks']
  },
  'MiniMax-M2.1': {
    displayName: 'MiniMax M2.1',
    provider: 'minimax',
    providerFull: 'MiniMax',
    description: 'Significant upgrade over MiniMax M2 with much stronger coding performance. M2.1 competes well against frontier models on many benchmark tasks and shows strong instruction following.',
    modelCardUrl: 'https://platform.minimaxi.com/document/Models',
    providerUrl: 'https://minimaxi.com',
    tier: 'frontier',
    highlights: ['Major M2 upgrade', 'Frontier-competitive', 'Strong instruction following']
  },
  'MiniMax-M2.5': {
    displayName: 'MiniMax M2.5',
    provider: 'minimax',
    providerFull: 'MiniMax',
    description: 'Mid-range M2 series model from MiniMax. Offers solid performance on standard coding tasks with some gaps on more complex multi-step work.',
    modelCardUrl: 'https://platform.minimaxi.com/document/Models',
    providerUrl: 'https://minimaxi.com',
    tier: 'mid-tier',
    highlights: ['Solid mid-range', 'Consistent', 'Good for standard work']
  },
  'MiniMax-M2.7': {
    displayName: 'MiniMax M2.7',
    provider: 'minimax',
    providerFull: 'MiniMax',
    description: 'Near-flagship M2 series model. M2.7 delivers strong performance across most coding benchmarks with particular strength in structured tasks and config editing.',
    modelCardUrl: 'https://platform.minimaxi.com/document/Models',
    providerUrl: 'https://minimaxi.com',
    tier: 'mid-tier',
    highlights: ['Near-flagship', 'Strong structured tasks', 'Good overall']
  }
};

// Fallback for models not in the registry
function fallbackMeta(modelId: string, provider: string): ModelMeta {
  return {
    displayName: modelId,
    provider,
    providerFull: provider.charAt(0).toUpperCase() + provider.slice(1),
    description: `${modelId} by ${provider}. No detailed information available yet for this model. Performance data is based on automated benchmark results.`,
    modelCardUrl: '',
    providerUrl: '',
    tier: 'experimental',
    highlights: []
  };
}

export function getModelMeta(modelId: string, provider: string): ModelMeta {
  return registry[modelId] ?? fallbackMeta(modelId, provider);
}
