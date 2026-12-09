import SceneFrame, { type SceneProps } from '../components/SceneFrame'
import LevelMap from './forever/LevelMap'
import './ForeverScene.css'

/** Forever Companion: hand-drawn level map (forever/) next to the copy. */
export default function ForeverScene(props: SceneProps) {
  return <SceneFrame {...props} flip art={() => <LevelMap lang={props.lang} />} />
}
