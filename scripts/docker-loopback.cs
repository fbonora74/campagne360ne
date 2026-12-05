using System;
using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

internal static class DockerLoopback
{
    private static string Quote(string value)
    {
        return "\"" + Regex.Replace(value, "(\\\\*)\"|(\\\\+)$", match =>
            match.Groups[1].Success
                ? new string('\\', 2 * match.Groups[1].Length + 1) + "\""
                : new string('\\', 2 * match.Groups[2].Length)) + "\"";
    }

    private static int Main(string[] args)
    {
        var executable = Environment.GetEnvironmentVariable("CAMPAGNE_DOCKER_EXE");
        if (String.IsNullOrEmpty(executable)) return 1;
        var create = args.Length > 0 && (args[0] == "create" || args[0] == "run" ||
            (args.Length > 1 && args[0] == "container" && (args[1] == "create" || args[1] == "run")));
        var commandLine = new StringBuilder();
        for (var i = 0; i < args.Length; i++)
        {
            var argument = args[i];
            if (create && i > 0 && (args[i - 1] == "-p" || args[i - 1] == "--publish") &&
                Regex.IsMatch(argument, @"^\d+:\d+(/(?:tcp|udp))?$"))
                argument = "127.0.0.1:" + argument;
            if (i > 0) commandLine.Append(' ');
            if (create && argument == "--name" && i + 1 < args.Length &&
                args[i + 1].StartsWith("supabase_auth_", StringComparison.Ordinal))
                commandLine.Append("--log-driver none -e GOTRUE_AUDIT_LOG_DISABLE_POSTGRES=true ");
            commandLine.Append(Quote(argument));
        }
        using (var child = Process.Start(new ProcessStartInfo(executable, commandLine.ToString()) {
            UseShellExecute = false, CreateNoWindow = true,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        }))
        {
            var output = child.StandardOutput.BaseStream.CopyToAsync(Console.OpenStandardOutput());
            var errors = child.StandardError.BaseStream.CopyToAsync(Console.OpenStandardError());
            Console.OpenStandardInput().CopyToAsync(child.StandardInput.BaseStream)
                .ContinueWith(_ => child.StandardInput.Close());
            child.WaitForExit();
            Task.WaitAll(output, errors);
            return child.ExitCode;
        }
    }
}
