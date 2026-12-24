// Shared by the converter and its encoding worker.
const maxWebpBytes=384*1024
const maxPngBytes=320*1024
const maxSide=256

// Export choices belong to the Maker. The Core reader accepts every square side.
const slackBytes=128000
const candidateSizes=side=>[side,...[224,192,160,144,128,112,96,80,64].filter(n=>n<side)]
