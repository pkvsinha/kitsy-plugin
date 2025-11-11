export type XDPluginOptions = {
  include?: string[];
  exclude?: string[];
  safelist?: string[];
  blocklist?: string[];
  alias?: Record<string,string>;
  outFile?: string;
  layers?: string[];
  env?: 'dev'|'prod';
  configFile?: string;
  virtualId?: string;
};

export type XDResolvedConfig = XDPluginOptions & {
  root: string;
  mode: 'development'|'production';
};