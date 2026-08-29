import express from 'express';
import { Util } from './src/libs';
var serverOption = {
    port: Number(process.env.PORT || 80),
    host: '0.0.0.0'
}

const app = express()
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.text({ type: ['text/plain', 'application/octet-stream'], limit: '2mb' }));
app.use(Util.logger())

/* Detect CookieRun packet generation before any route handler. This is
 * especially important for endpoints such as serverTime/versionCombo that
 * return a packet without otherwise parsing the request body. */
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.method === 'POST' && /\.ds(?:$|\?)/i.test(req.path)) {
        try {
            Util.parsePacket(req);
        } catch (_) {
            // Some maintenance/compatibility requests can be body-less.
        }
    }
    next();
})

/* get template from "./views" folder */
app.set('views', './views');
app.set('view engine', 'ejs');          

/* Get main router */
import { main } from './src/files/main'; app.use("/", main);
/* Get api router */
import { api } from './src/files/api'; app.use("/v1", api);
/* Get game router */
import { game } from './src/files/game'; app.use("/", game); app.use("//", game);
/* Get playGame router */
import { play } from './src/files/play'; app.use("/", play); app.use("//", play);
/* Get CookieRun 1.47 compatibility router */
import { legacy47 } from './src/files/legacy47'; app.use("/", legacy47); app.use("//", legacy47);

/* Set static dir for user */
app.use("/download", express.static('./src/asset/download'))
app.use("/sdks", express.static('./src/asset/sdks'))
app.use("/static", express.static('./src/static'))

/* process Error */
app.use(function(err : Error, req : express.Request, res : express.Response, next : Function) {
    console.error(err.stack);
    res
      .status(500)
      .send(`Error occured`);
  });



/* process Not Found */
app.get("*", (req : express.Request , res : express.Response)=>{
	res
    .status(404)
    .send(`Not found`)
    Util.printConsole(`${req.method} | ${res.statusCode} | PATH : ${req.url}`, "warning")
})

app.post("*", (req : express.Request , res : express.Response)=>{
	res
    .status(404)
    .send(`Not found`)
    Util.printConsole(`${req.method} | ${res.statusCode} | PATH : ${req.url}`, "warning")
})



/* Run Server */
app.listen(serverOption.port, serverOption.host, async ()=>{
    Util.printConsole(`SERVER LISTING ON ${serverOption.port}`, "alert"); 

    /** START SCRIPT */

    Util.printConsole(`START OPENING PROCESS!`, "alert")
    await Util.setLifeFive() 
    await Util.setKeyThree() 

})




