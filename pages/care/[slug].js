import Chapter from '../../components/Chapter'
import {chapterProps,paths} from '../../data/chapters'
export const getStaticPaths=()=>paths('care')
export const getStaticProps=({params})=>chapterProps('care',params.slug)
export default Chapter
