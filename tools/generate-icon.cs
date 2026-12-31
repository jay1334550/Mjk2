using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Collections.Generic;

class GenerateIcon
{
    static Color C(string hex) { return ColorTranslator.FromHtml(hex); }
    static GraphicsPath RoundRect(float x, float y, float w, float h, float r)
    {
        var p = new GraphicsPath();
        p.AddArc(x, y, r * 2, r * 2, 180, 90);
        p.AddArc(x + w - r * 2, y, r * 2, r * 2, 270, 90);
        p.AddArc(x + w - r * 2, y + h - r * 2, r * 2, r * 2, 0, 90);
        p.AddArc(x, y + h - r * 2, r * 2, r * 2, 90, 90);
        p.CloseFigure();
        return p;
    }
    static Bitmap Draw(int size)
    {
        var bmp = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.ScaleTransform(size / 256f, size / 256f);
            using (var box = RoundRect(5, 5, 246, 246, 48))
            using (var bg = new LinearGradientBrush(new Point(20, 0), new Point(225, 256), C("#103c55"), C("#030b19")))
            using (var edge = new Pen(C("#16728a"), 2))
            {
                g.FillPath(bg, box);
                g.DrawPath(edge, box);
                g.SetClip(box);
            }
            using (var ring = new Pen(Color.FromArgb(85, 55, 215, 230), 2))
            {
                g.DrawArc(ring, 26, 26, 204, 204, 195, 130);
                g.DrawArc(ring, 26, 26, 204, 204, 18, 130);
                g.DrawArc(ring, 43, 43, 170, 170, 215, 95);
                g.DrawArc(ring, 43, 43, 170, 170, 35, 95);
            }
            using (var whale = new GraphicsPath())
            {
                whale.StartFigure();
                whale.AddBezier(36,135, 31,106, 64,84, 103,91);
                whale.AddBezier(103,91, 134,96, 159,116, 179,91);
                whale.AddBezier(179,91, 182,76, 186,66, 199,55);
                whale.AddBezier(199,55, 195,71, 204,78, 223,77);
                whale.AddBezier(223,77, 216,93, 201,100, 187,101);
                whale.AddBezier(187,101, 180,140, 149,169, 109,174);
                whale.AddBezier(109,174, 69,180, 41,164, 36,135);
                whale.CloseFigure();
                using (var glow = new Pen(Color.FromArgb(60, 28, 225, 230), 9))
                using (var fill = new LinearGradientBrush(new Point(75,88), new Point(125,178), C("#a7fff0"), C("#0fa8d3")))
                using (var outline = new Pen(C("#69f5ec"), 2))
                {
                    g.DrawPath(glow, whale);
                    g.FillPath(fill, whale);
                    g.DrawPath(outline, whale);
                }
            }
            using (var fin = new GraphicsPath())
            {
                fin.AddBezier(96,142, 105,150, 111,166, 137,180);
                fin.AddBezier(137,180, 118,182, 94,168, 86,153);
                fin.CloseFigure();
                using (var b = new SolidBrush(C("#087eaa"))) g.FillPath(b, fin);
                using (var p = new Pen(C("#58d9de"), 2)) g.DrawPath(p, fin);
            }
            using (var line = new Pen(Color.FromArgb(190, 5, 71, 98), 3))
            {
                g.DrawBezier(line, 43,143, 62,154, 79,153, 93,145);
                g.DrawBezier(line, 48,153, 59,161, 75,164, 88,157);
            }
            using (var eye = new SolidBrush(C("#04253b")))
            using (var spark = new SolidBrush(C("#e6fff7")))
            {
                g.FillEllipse(eye, 54, 121, 12, 12);
                g.FillEllipse(spark, 57, 122, 4, 4);
            }
            using (var water = new Pen(C("#62e9e5"), 4))
            {
                water.StartCap = LineCap.Round;
                water.EndCap = LineCap.Round;
                g.DrawBezier(water, 83,86, 83,75, 77,69, 70,65);
                g.DrawBezier(water, 88,84, 91,72, 99,69, 104,65);
                g.DrawLine(water, 86,72, 88,58);
            }
            using (var pixel = new SolidBrush(C("#4de2e4")))
            {
                g.FillRectangle(pixel, 57, 62, 5, 5);
                g.FillRectangle(pixel, 110, 54, 5, 5);
                g.FillRectangle(pixel, 38, 91, 4, 4);
                g.FillRectangle(pixel, 208, 123, 5, 5);
            }
        }
        return bmp;
    }
    static void Main(string[] args)
    {
        if (args.Length > 1)
            using (var preview = Draw(256)) preview.Save(args[1], ImageFormat.Png);
        var frames = new List<byte[]>();
        int[] sizes = {16, 32, 48, 64, 128, 256};
        foreach (int size in sizes)
        {
            using (var bmp = Draw(size))
            using (var ms = new MemoryStream())
            {
                bmp.Save(ms, ImageFormat.Png);
                frames.Add(ms.ToArray());
            }
        }
        using (var file = File.Create(args[0]))
        using (var writer = new BinaryWriter(file))
        {
            writer.Write((ushort)0); writer.Write((ushort)1); writer.Write((ushort)sizes.Length);
            int offset = 6 + 16 * sizes.Length;
            for (int i = 0; i < sizes.Length; i++)
            {
                writer.Write((byte)(sizes[i] % 256)); writer.Write((byte)(sizes[i] % 256));
                writer.Write((byte)0); writer.Write((byte)0);
                writer.Write((ushort)1); writer.Write((ushort)32);
                writer.Write(frames[i].Length); writer.Write(offset);
                offset += frames[i].Length;
            }
            foreach (var frame in frames) writer.Write(frame);
        }
    }
}
