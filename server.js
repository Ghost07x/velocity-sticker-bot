const express = require('express');
const app = express();
const { exec } = require('child_process');
const path = require('path');

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/stickers', express.static(path.join(__dirname, 'stickers')));

// Trigger the Playwright bot
app.get('/windowsticker', (req, res) => {
  const vin = req.query.vin;
  const store = req.query.store;

  if (!vin) return res.status(400).send("VIN required");

  console.log(`📥 VIN received: ${vin} from ${store}`);

  // Run the sticker bot with environment vars
  const command = `VIN=${vin} node velocityStickerBot.js`;

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error(`❌ Exec error: ${error}`);
      return res.status(500).send("Screenshot failed");
    }
    console.log(`✅ Screenshot complete for ${vin}`);
    const imageUrl = `/stickers/window_sticker_${vin}.png`;
    res.json({ success: true, vin, image: imageUrl });
  });
});

app.listen(PORT, () => {
  console.log(`🖥️ Server running on port ${PORT}`);
});
