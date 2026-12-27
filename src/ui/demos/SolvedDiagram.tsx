import {Component,lazy,Suspense,type ComponentType} from 'react'
import {sketches} from './sketches'

type Plot=ComponentType<{id:string}>
type Loader=()=>Promise<{default:Plot}>
const diagram:Record<string,Loader>={}
function attach(keys:string,load:Loader){
  for(const id of keys.split(' ')){
    if(Object.hasOwn(diagram,id))throw Error('重复的图解 '+id)
    diagram[id]=load
  }
}
attach(Object.keys(sketches).join(' '),async()=>({default:(await import('./Sketch')).SketchPlot}))
attach('p1-2017-04 p2-2017-06',async()=>({default:(await import('./Areas')).Race}))
attach('p2-2012-17',async()=>({default:(await import('./Areas')).LogTangent}))
attach('p2-2008-02 p3-2008-02',async()=>({default:(await import('./Areas')).PartsAreas}))
attach('p3-1987-15 p3-1987-39',async()=>({default:(await import('./Areas')).SplitArea}))
attach('p2-1987-19',async()=>({default:(await import('./Areas')).ParabolaStrip}))
attach('p3-1994-15 p3-1994-35',async()=>({default:(await import('./Areas')).SharedTangent}))

attach('p3-2025-19',async()=>({default:(await import('./Areas')).Reflection}))
attach('p2-2008-06 p3-2008-04',async()=>({default:(await import('./Polar')).Annulus}))
attach('p1-2014-03 p1-2022-18 p2-2022-19 p3-2022-19',async()=>({default:(await import('./Polar')).Mixed}))
attach('p3-2023-19',async()=>({default:(await import('./Polar')).ShiftCircle}))
attach('p2-2022-15',async()=>({default:(await import('./Polar')).Rose}))
attach('p1-2024-17',async()=>({default:(await import('./Polar')).Corner}))

attach('p1-2001-06 p2-2001-10 p1-2003-07 p2-2003-10 p1-2015-01 p2-2015-04 p3-2015-02 p2-2016-04 p3-2016-01',async()=>({default:(await import('./Signs')).SignWalk}))
attach('p1-2007-03 p2-2007-03 p3-2007-03 p1-2009-03 p2-2009-06 p3-2009-04',async()=>({default:(await import('./Signs')).Accumulation}))
attach('p2-2019-02 p3-2019-10',async()=>({default:(await import('./Signs')).Inflect}))
attach('p3-2015-03 p2-2025-20 p2-2027-18',async()=>({default:(await import('./Angles')).Lens}))
attach('p2-2024-06 p3-2024-03 p2-2007-08 p3-2007-04 p1-2025-04 p2-2025-05',async()=>({default:(await import('./Angles')).Horizontal}))
attach('p1-2019-17 p2-2019-19 p3-2019-18',async()=>({default:(await import('./Waves')).Damped}))
attach('p1-2012-04 p2-2012-04',async()=>({default:(await import('./Waves')).Weighted}))
attach('p1-2019-06 p1-2024-05 p1-2023-07 p2-2023-10 p3-2023-07 p1-2026-07 p1-2026-17 p2-2026-19 p3-2026-19 p2-2025-19 p1-2024-20 p1-1989-19 p1-1989-44 p1-2001-16 p2-2001-17 p2-1993-17 p2-1994-20 p2-2016-20 p3-1988-17 p3-1988-39 p1-2013-19 p1-2027-19 p1-1987-15 p1-1987-36 p1-2018-17 p2-1987-09 p1-2025-20 p1-2022-19 p1-2023-19 p2-2013-16 p3-2013-16',async()=>({default:(await import('./Spatial')).Spatial}))

attach('p1-2026-21 p2-2026-22 p3-2026-21',async()=>({default:(await import('./Linear')).FactorPower}))
attach('p3-2025-21',async()=>({default:(await import('./Linear')).TwoColumns}))
attach('p2-2022-22 p3-2022-21 p2-2023-22 p3-2023-21 p2-2024-22 p2-2025-22 p2-2027-22 p3-2027-21',async()=>({default:(await import('./Linear')).Spectrum}))
attach('p2-2021-22 p3-2021-21',async()=>({default:(await import('./Linear')).Repeated}))
attach('p1-2027-21',async()=>({default:(await import('./Linear')).Cycle}))
attach('p1-2024-21',async()=>({default:(await import('./Linear')).Recurrence}))

attach('p1-2009-22 p3-2009-23 p3-2010-23',async()=>({default:(await import('./Counting')).Balls}))
attach('p3-1987-23 p3-1987-46',async()=>({default:(await import('./Counting')).UpdatedBoxes}))
attach('p1-2027-08 p3-2027-08',async()=>({default:(await import('./Counting')).Factory}))
attach('p1-2026-10 p3-2026-10',async()=>({default:(await import('./Counting')).Memoryless}))
attach('p1-2021-22 p3-2021-22',async()=>({default:(await import('./Counting')).Stick}))
attach('p3-1997-20',async()=>({default:(await import('./Counting')).Lift}))

attach('p1-2024-22 p3-2024-22',async()=>({default:(await import('./Statistics')).Maximum}))
attach('p1-2025-22 p3-2025-22',async()=>({default:(await import('./Statistics')).Deductible}))
attach('p1-2027-10 p3-2027-10',async()=>({default:(await import('./Statistics')).UniformTrapezium}))
attach('p1-2023-22',async()=>({default:(await import('./Statistics')).Disk}))
attach('p1-2021-10 p1-2025-10',async()=>({default:(await import('./Statistics')).Rejection}))
attach('p3-2025-10 p3-1987-22 p3-1987-45',async()=>({default:(await import('./Statistics')).Empirical}))
attach('p1-2027-22 p3-2027-22',async()=>({default:(await import('./Statistics')).GeometricMLE}))

attach('p3-2027-14 p3-2024-14 p3-2022-18 p3-2020-11 p3-2019-12 p3-2018-04 p3-2017-11 p3-2016-16 p3-2015-17 p3-2014-09 p3-2013-18 p3-2012-17 p3-2007-05 p3-2004-18 p3-1998-13 p3-1989-36 p3-1987-18 p3-1987-41',async()=>({default:(await import('./Economics')).PriceCurve}))
attach('p3-2026-04',async()=>({default:(await import('./Economics')).AveragePurchase}))

attach('p1-2025-17 p2-2025-17 p3-2025-17',async()=>({default:(await import('./Recent25')).Fractions}))
attach('p1-2025-18',async()=>({default:(await import('./Recent25')).Ratio}))
attach('p1-2025-19 p2-2025-21 p3-2025-20',async()=>({default:(await import('./Recent25')).Secants}))
attach('p1-2025-21',async()=>({default:(await import('./Recent25')).Nilpotent}))
attach('p2-2025-18 p3-2025-18',async()=>({default:(await import('./Recent25')).ReverseLimit}))
attach('p1-2026-18',async()=>({default:(await import('./Recent26')).Exact}))
attach('p1-2026-19',async()=>({default:(await import('./Recent26')).GreenLoop}))
attach('p1-2026-20',async()=>({default:(await import('./Recent26')).ThreeZeros}))
attach('p2-2026-18 p3-2026-18',async()=>({default:(await import('./Recent26')).CubicCap}))
attach('p2-2026-20',async()=>({default:(await import('./Recent26')).Spindle}))
attach('p2-2026-21',async()=>({default:(await import('./Recent26')).OrderDrop}))
attach('p3-2026-17',async()=>({default:(await import('./Recent26')).PowerTail}))
attach('p3-2026-20',async()=>({default:(await import('./Recent26')).VerticalStrip}))
attach('p1-2027-17 p2-2027-19 p3-2027-19',async()=>({default:(await import('./Recent27')).FlatSpot}))
attach('p1-2027-18',async()=>({default:(await import('./Recent27')).QuarterBall}))
attach('p1-2027-20',async()=>({default:(await import('./Recent27')).EndSigns}))
attach('p2-2027-17 p3-2027-17',async()=>({default:(await import('./Recent27')).Implicit}))
attach('p2-2027-20',async()=>({default:(await import('./Recent27')).Squeeze}))
attach('p2-2027-21',async()=>({default:(await import('./Recent27')).MirrorArea}))
attach('p3-2027-18',async()=>({default:(await import('./Recent27')).PolarCut}))
attach('p3-2027-20',async()=>({default:(await import('./Recent27')).MovingRing}))

attach('p2-2024-17 p3-2024-17',async()=>({default:(await import('./Recent24')).ProductRegion}))
attach('p1-2024-18',async()=>({default:(await import('./Recent24')).TriangleRange}))
attach('p2-2024-18',async()=>({default:(await import('./Recent24')).RootIntegral}))
attach('p3-2024-18',async()=>({default:(await import('./Recent24')).Curvature}))
attach('p1-2024-19 p3-2024-20 p2-2024-21',async()=>({default:(await import('./Recent24')).Interpolate}))
attach('p2-2024-19',async()=>({default:(await import('./Recent24')).BandVolume}))
attach('p3-2024-19',async()=>({default:(await import('./Recent24')).BandArea}))
attach('p2-2024-20',async()=>({default:(await import('./Recent24')).Operators}))
attach('p3-2024-21',async()=>({default:(await import('./Recent24')).Freedom}))

attach('p1-2023-17',async()=>({default:(await import('./Recent23')).SignedContact}))
attach('p2-2023-17',async()=>({default:(await import('./Recent23')).AxisTriangle}))
attach('p3-2023-17',async()=>({default:(await import('./Recent23')).ImplicitPeak}))
attach('p1-2023-18',async()=>({default:(await import('./Recent23')).Valley}))
attach('p2-2023-18',async()=>({default:(await import('./Recent23')).CosSquare}))
attach('p3-2023-18 p2-2023-19',async()=>({default:(await import('./Recent23')).FarStrip}))
attach('p1-2023-20 p3-2023-20 p2-2023-21',async()=>({default:(await import('./Recent23')).MiddlePoint}))
attach('p2-2023-20',async()=>({default:(await import('./Recent23')).EllipseRatio}))
attach('p1-2023-21',async()=>({default:(await import('./Recent23')).Congruent}))
attach('p3-2023-22',async()=>({default:(await import('./Recent23')).HeavyTail}))

attach('p1-2022-17 p3-2022-17',async()=>({default:(await import('./Recent22')).Asymptote}))
attach('p2-2022-17',async()=>({default:(await import('./Recent22')).SmallSteps}))
attach('p2-2022-18',async()=>({default:(await import('./Recent22')).ArcLength}))
attach('p1-2022-20 p2-2022-21',async()=>({default:(await import('./Recent22')).AverageHeight}))
attach('p2-2022-20',async()=>({default:(await import('./Recent22')).SaddleSlices}))
attach('p3-2022-20',async()=>({default:(await import('./Recent22')).EndpointSeries}))
attach('p1-2022-21',async()=>({default:(await import('./Recent22')).RankOne}))
attach('p1-2022-22 p3-2022-22',async()=>({default:(await import('./Recent22')).ExponentialMean}))

attach('p1-2021-17 p2-2021-17',async()=>({default:(await import('./Recent21')).Remainders}))
attach('p3-2021-17',async()=>({default:(await import('./Recent21')).Jumps}))
attach('p1-2021-18',async()=>({default:(await import('./Recent21')).TwoSeries}))
attach('p2-2021-18',async()=>({default:(await import('./Recent21')).SplitRational}))
attach('p3-2021-18',async()=>({default:(await import('./Recent21')).SplitValley}))
attach('p1-2021-19',async()=>({default:(await import('./Recent21')).CircleDistance}))
attach('p2-2021-19',async()=>({default:(await import('./Recent21')).RevolveArc}))
attach('p3-2021-19',async()=>({default:(await import('./Recent21')).AngularIntegral}))
attach('p1-2021-20',async()=>({default:(await import('./Recent21')).PositiveDisk}))
attach('p2-2021-20',async()=>({default:(await import('./Recent21')).NormalLine}))
attach('p3-2021-20',async()=>({default:(await import('./Recent21')).PowerSteps}))
attach('p1-2021-21',async()=>({default:(await import('./Recent21')).RootDirections}))
attach('p2-2021-21',async()=>({default:(await import('./Recent21')).Lemniscate}))

export const solvedKeys=Object.keys(diagram)
export const hasDrawing=(id:string)=>Object.hasOwn(diagram,id)
// An optional diagram should never replace an open explanation or a partially
// graded paper with the application's global error screen. A rejected lazy
// component must be recreated to retry the import.
type PlotProps={id:string,load:Loader}
export class OptionalDiagram extends Component<PlotProps,{failed:boolean,View:Plot}>{
  state={failed:false,View:lazy(this.props.load)}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(this.state.failed)return <div className="concept-demo between wrap" role="status">
      <span className="meta">互动图暂时没能载入，文字讲解仍可阅读。</span>
      <button className="btn small" type="button" onClick={()=>this.setState({failed:false,View:lazy(this.props.load)})}>重试图解</button>
    </div>
    const {View}=this.state
    return <Suspense fallback={<div className="meta" data-diagram-pending="">正在载入图解…</div>}><View id={this.props.id}/></Suspense>
  }
}
export function SolvedDiagram({id}:{id:string}){
  return hasDrawing(id)?<OptionalDiagram key={id} id={id} load={diagram[id]}/>:null
}
