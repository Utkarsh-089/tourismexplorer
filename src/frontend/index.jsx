import TourismExplorer from './TourismExplorer';
import { withHD } from '@hyperdart/frontend';

/**
 * withHD wires the component into hyperDart: it supplies searchData, UIOptions
 * and messageHandlers, and provides the BrowserRouter the routes rely on.
 * It must stay in place for both sandbox and production.
 */
export default withHD(TourismExplorer);
