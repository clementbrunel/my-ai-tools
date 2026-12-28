import SceneFrame, { type SceneProps } from '../components/SceneFrame'
import ScoreSheet from './cbl-scores/ScoreSheet'
import './CblScoresScene.css'

/** CBL Scores: a small playable score sheet (cbl-scores/) next to the copy. */
export default function CblScoresScene(props: SceneProps) {
  return <SceneFrame {...props} art={() => <ScoreSheet lang={props.lang} />} />
}
