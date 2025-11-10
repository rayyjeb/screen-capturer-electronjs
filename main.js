const { app, BrowserWindow, ipcMain, screen, desktopCapturer, shell, systemPreferences, Tray, Menu } = require("electron")
const path = require("node:path")
const fs = require("node:fs")
// Is app ready and initalized ? Show the app window
const os = require("node:os")

app.whenReady().then(() => {
    const window = new BrowserWindow({
        webPreferences: {
            contextIsolation: false,
            nodeIntegration: true
        },
        frame: false,
        transparent: true,
        show: false
    })
    const iconPath = path.join(__dirname, "./assets/trayIcon.png")
    const tray = new Tray(iconPath)
    tray.setToolTip('Screen Capturer')
    tray.on("click", () => {
        if (window.isVisible()) {
            window.hide()
        } else {
            window.show()
        }
    })
const menuTemplate = [
    {
        label: "Quit",
        click: ()=>{
            app.quit()
        }
    }
]

const contextMenu = Menu.buildFromTemplate(menuTemplate)
tray.setContextMenu(contextMenu)
    window.loadFile("index.html")

    ipcMain.on("capture-screen", async () => {
        try {
            // Check screen recording permission on macOS
            if (process.platform === 'darwin') {
                const status = systemPreferences.getMediaAccessStatus('screen')
                if (status !== 'granted') {
                    console.log('Screen recording permission not granted. Please enable it in System Preferences > Privacy & Security > Screen Recording')
                    return
                }
            }

            const screenSize = screen.getPrimaryDisplay().workAreaSize;
            const screens = await desktopCapturer.getSources({
                types: ["screen"],
                thumbnailSize: {
                    width: screenSize.width,
                    height: screenSize.height
                }
            })

            if (!screens || screens.length === 0) {
                console.error("No screens found")
                return
            }

            const img = screens[0].thumbnail.toPNG();
            const timeStamp = new Date().toISOString().replace(/[:.]/g, '-')
            const filename = `screenshot-${timeStamp}.png`
            const filePath = path.join(os.homedir(), filename)

            fs.writeFile(filePath, img, (err) => {
                if (err) {
                    console.error("Failed to save screenshot:", err)
                    return
                }
                shell.openExternal(`file://${filePath}`)
            })
        } catch (error) {
            console.error("Failed to capture screen:", error)
        }
    })
})