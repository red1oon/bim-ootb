// ⚠ DO NOT REMOVE — QrDecode: an INDEPENDENT QR reader for the witnesses (W-QR-PRINT, bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "Item 3c").
// The QR images the twin / viewer draw come from qrcode.min.js; reading them back with that same library would prove nothing. This reads them with ZXing (com.google.zxing core),
// the library legacy iDempiere's barcode4j QR encoder is built on — so "decoded == the value" is judged by legacy's own QR stack.
// RUN: java -cp <zxing core jar> tests/tools/QrDecode.java <image>...     (Java 11+ single-file launch; GIF / PNG via ImageIO)
// OUT: one line per image: <image>\t<base64 of the UTF-8 text>   or   <image>\tERR <reason>
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class QrDecode {
  public static void main(String[] args) throws Exception {
    Map<DecodeHintType, Object> hints = new EnumMap<>(DecodeHintType.class);
    hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
    hints.put(DecodeHintType.CHARACTER_SET, "UTF-8");
    for (String f : args) {
      try {
        BufferedImage img = ImageIO.read(new File(f));
        if (img == null) { System.out.println(f + "\tERR unreadable image"); continue; }
        int w = img.getWidth(), h = img.getHeight(); int[] px = img.getRGB(0, 0, w, h, null, 0, w);
        BinaryBitmap bm = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(w, h, px)));
        Result r = new QRCodeReader().decode(bm, hints);
        System.out.println(f + "\t" + Base64.getEncoder().encodeToString(r.getText().getBytes(StandardCharsets.UTF_8)));
      } catch (Exception e) { System.out.println(f + "\tERR " + e.getClass().getSimpleName()); }
    }
  }
}
