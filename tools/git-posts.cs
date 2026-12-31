using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Windows.Forms;

class GitPosts : Form
{
    readonly string root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".."));
    readonly ListBox list = new ListBox();
    readonly TextBox message = new TextBox();
    readonly TextBox output = new TextBox();
    readonly Button publish = new Button();
    readonly List<string> posts = new List<string>();

    [STAThread]
    static void Main() { Application.EnableVisualStyles(); Application.Run(new GitPosts()); }

    GitPosts()
    {
        Text = "Mjk2 - Git 發布";
        ClientSize = new Size(540, 390);
        StartPosition = FormStartPosition.CenterScreen;
        var label = new Label { Text = "選擇文章編號，然後提交並推送。", Left = 16, Top = 14, Width = 480 };
        Controls.Add(label);
        list.SetBounds(16, 42, 508, 200);
        Controls.Add(list);
        string dir = Path.Combine(root, "content", "posts");
        foreach (string path in Directory.GetFileSystemEntries(dir).OrderBy(p => p))
        {
            string name = Path.GetFileName(path);
            if ((Directory.Exists(path) && File.Exists(Path.Combine(path, "index.md"))) ||
                (File.Exists(path) && Path.GetExtension(path).Equals(".md", StringComparison.OrdinalIgnoreCase) && name != "_index.md"))
            {
                posts.Add(name);
                list.Items.Add(posts.Count + ". " + name);
            }
        }
        message.SetBounds(16, 255, 508, 25);
        Controls.Add(message);
        list.SelectedIndexChanged += delegate {
            if (list.SelectedIndex >= 0) message.Text = "Publish post: " + posts[list.SelectedIndex];
        };
        if (posts.Count > 0) list.SelectedIndex = 0;
        publish.Text = "Git 提交並推送";
        publish.SetBounds(16, 292, 160, 32);
        publish.Enabled = posts.Count > 0;
        Controls.Add(publish);
        output.Multiline = true;
        output.ReadOnly = true;
        output.ScrollBars = ScrollBars.Vertical;
        output.SetBounds(16, 336, 508, 38);
        Controls.Add(output);
        publish.Click += Publish;
    }

    static string Quote(string s)
    {
        var result = new System.Text.StringBuilder();
        result.Append((char)34);
        int slashes = 0;
        foreach (char c in s)
        {
            if (c == (char)92) { slashes++; continue; }
            if (c == (char)34) result.Append((char)92, slashes * 2 + 1);
            else result.Append((char)92, slashes);
            slashes = 0;
            result.Append(c);
        }
        result.Append((char)92, slashes * 2);
        result.Append((char)34);
        return result.ToString();
    }

    string Git(params string[] args)
    {
        var info = new ProcessStartInfo("git", String.Join(" ", args.Select(Quote)));
        info.WorkingDirectory = root;
        info.UseShellExecute = false;
        info.CreateNoWindow = true;
        info.RedirectStandardOutput = true;
        info.RedirectStandardError = true;
        using (var process = Process.Start(info))
        {
            var stdout = process.StandardOutput.ReadToEndAsync();
            var stderr = process.StandardError.ReadToEndAsync();
            process.WaitForExit();
            string result = stdout.Result + stderr.Result;
            if (process.ExitCode != 0) throw new Exception(result);
            return result;
        }
    }

    void Publish(object sender, EventArgs e)
    {
        if (list.SelectedIndex < 0 || String.IsNullOrWhiteSpace(message.Text)) return;
        string path = "content/posts/" + posts[list.SelectedIndex];
        if (MessageBox.Show("提交並推送 " + path + "？", "確認發布", MessageBoxButtons.YesNo) != DialogResult.Yes) return;
        string commitMessage = message.Text;
        publish.Enabled = false;
        list.Enabled = false;
        output.Text = "Git 正在執行…";
        var worker = new BackgroundWorker();
        worker.DoWork += delegate(object s, DoWorkEventArgs a) {
            Git("add", "--", path);
            string changes = Git("diff", "--cached", "--name-only", "--", path);
            if (!String.IsNullOrWhiteSpace(changes))
                Git("commit", "--only", "-m", commitMessage, "--", path);
            try { a.Result = Git("push"); }
            catch (Exception ex) { throw new Exception("提交可能已完成，推送失敗。\n" + ex.Message); }
        };
        worker.RunWorkerCompleted += delegate(object s, RunWorkerCompletedEventArgs a) {
            publish.Enabled = true;
            list.Enabled = true;
            output.Text = a.Error == null ? "推送完成。\n" + a.Result : a.Error.Message;
            MessageBox.Show(output.Text, "Mjk2 Git");
            worker.Dispose();
        };
        worker.RunWorkerAsync();
    }
}
