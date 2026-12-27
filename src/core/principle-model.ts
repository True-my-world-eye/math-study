export const kinds=['定义','定理','性质','法则','方法','模型','公式','判据'] as const
export type Contrast={caption:string,rows:{term:string,body:string}[]}
export type Principle={terms:string[],boundary:string,contrast?:Contrast,kind:(typeof kinds)[number],lead?:string,body:string[],purpose:string}
