import { Dialog } from './Dialog'

/** iPhone and iPad have no install prompt, so show the steps. */
export function InstallModal({ close }: { close: () => void }) {
  return (
    <Dialog className="keys" label="Install the app" close={close}>
      <header><h2>INSTALL ON IPHONE OR IPAD</h2><button className="btn" onClick={close}>CLOSE</button></header>
      <ol className="body howto">
        <li>Open this page in Safari.</li>
        <li>Tap the Share button (a square with an arrow pointing up).</li>
        <li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
      </ol>
      <p className="note pad">The app then opens full screen from its own icon and works offline.</p>
    </Dialog>
  )
}
